import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '@/firebase/config';
import {
  getUserProfile,
  recordActivityLog,
  saveUserProfile,
} from '@/firebase/firestore';
import { cacheUserProfile, getCachedUserProfile } from '@/services/indexedDb';
import type { UserProfile, UserSettings } from '@/types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isConfigured: boolean;
  refreshProfile: () => Promise<void>;
  updateProfileState: (updated: UserProfile) => void;
  updateSettings: (partial: Partial<UserSettings>) => Promise<void>;
}

const DEFAULT_SETTINGS: UserSettings = {
  autoLockMinutes: 5,
  clipboardClearSeconds: 30,
  theme: 'dark',
  biometricEnabled: false,
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadOrCreateProfile = useCallback(async (firebaseUser: User) => {
    const now = Date.now();
    const fallbackProfile: UserProfile = {
      uid: firebaseUser.uid,
      email: firebaseUser.email ?? '',
      displayName: firebaseUser.displayName ?? firebaseUser.email?.split('@')[0] ?? 'User',
      photoURL: firebaseUser.photoURL ?? undefined,
      emailVerified: firebaseUser.emailVerified,
      settings: DEFAULT_SETTINGS,
      createdAt: now,
      updatedAt: now,
    };

    try {
      let existing = await getUserProfile(firebaseUser.uid);
      if (!existing) {
        existing = fallbackProfile;
        await saveUserProfile(existing);
      } else if (existing.emailVerified !== firebaseUser.emailVerified) {
        existing = {
          ...existing,
          emailVerified: firebaseUser.emailVerified,
          updatedAt: Date.now(),
        };
        await saveUserProfile(existing);
      }
      await cacheUserProfile(existing);
      setProfile(existing);
    } catch {
      const cached = await getCachedUserProfile(firebaseUser.uid);
      if (cached) {
        setProfile(cached);
      } else {
        await cacheUserProfile(fallbackProfile).catch(() => {});
        setProfile(fallbackProfile);
      }
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await loadOrCreateProfile(firebaseUser);
        if (navigator.onLine) {
          recordActivityLog(firebaseUser.uid, {
            id: crypto.randomUUID(),
            action: 'login',
            details: 'Session authenticated',
            userAgent: navigator.userAgent,
            timestamp: Date.now(),
          }).catch(() => {});
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [loadOrCreateProfile]);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    await user.reload();
    await loadOrCreateProfile(user);
  }, [user, loadOrCreateProfile]);

  const updateProfileState = useCallback((updated: UserProfile) => {
    setProfile(updated);
    cacheUserProfile(updated).catch(() => {});
  }, []);

  const updateSettings = useCallback(
    async (partial: Partial<UserSettings>) => {
      if (!profile) return;
      const updated: UserProfile = {
        ...profile,
        settings: { ...profile.settings, ...partial },
        updatedAt: Date.now(),
      };
      setProfile(updated);
      await cacheUserProfile(updated);
      if (navigator.onLine) {
        await saveUserProfile(updated);
      }
    },
    [profile]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isConfigured: isFirebaseConfigured,
        refreshProfile,
        updateProfileState,
        updateSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

