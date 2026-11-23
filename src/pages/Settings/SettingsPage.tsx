import React, { useState } from 'react';
import { Moon, Save, Sun, Trash2, User } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { changeAccountPassword, updateUserDisplayName } from '@/firebase/auth';
import { saveUserProfile } from '@/firebase/firestore';
import { clearUserLocalCache } from '@/services/indexedDb';

export const SettingsPage: React.FC = () => {
  const { user, profile, updateProfileState, updateSettings } = useAuth();
  const { theme, setTheme } = useTheme();

  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [autoLockMinutes, setAutoLockMinutes] = useState(profile?.settings.autoLockMinutes ?? 5);
  const [clipboardSeconds, setClipboardSeconds] = useState(
    profile?.settings.clipboardClearSeconds ?? 30
  );

  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isPasswordUser = user?.providerData.some((p) => p.providerId === 'password');

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await updateUserDisplayName(user, displayName);
      const updated = {
        ...profile,
        displayName: displayName.trim(),
        updatedAt: Date.now(),
      };
      await saveUserProfile(updated);
      updateProfileState(updated);
      await updateSettings({
        autoLockMinutes,
        clipboardClearSeconds: clipboardSeconds,
        theme,
      });
      setStatusMsg('Profile and vault preferences saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save settings.');
    }
  };

  const handleAccountPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await changeAccountPassword(user, currPass, newPass);
      setCurrPass('');
      setNewPass('');
      setStatusMsg('Firebase account password updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update account password.');
    }
  };

  const handleClearCache = async () => {
    if (!user) return;
    await clearUserLocalCache(user.uid);
    setStatusMsg('Local encrypted IndexedDB cache cleared.');
  };

  return (
    <div className="max-w-3xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage your profile, security timers, theme, and offline storage
        </p>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs">
          {errorMsg}
        </div>
      )}

      {/* Profile & Vault Preferences */}
      <form
        onSubmit={handleSaveProfile}
        className="p-6 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 space-y-5"
      >
        <div className="flex items-center gap-2">
          <User className="w-4 h-4 text-indigo-500" />
          <h2 className="text-base font-bold">Profile & Vault Preferences</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Email Address
            </label>
            <input
              type="text"
              disabled
              value={user?.email ?? ''}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-950/50 border border-slate-200 dark:border-slate-800 text-sm text-slate-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Auto-Lock Vault After Inactivity
            </label>
            <select
              value={autoLockMinutes}
              onChange={(e) => setAutoLockMinutes(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-sm outline-none"
            >
              <option value={1}>1 minute</option>
              <option value={5}>5 minutes</option>
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={0}>Never (Manual lock only)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Clipboard Auto-Clear
            </label>
            <select
              value={clipboardSeconds}
              onChange={(e) => setClipboardSeconds(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-sm outline-none"
            >
              <option value={15}>15 seconds</option>
              <option value={30}>30 seconds</option>
              <option value={60}>60 seconds</option>
              <option value={0}>Disabled</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
            Appearance
          </label>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold ${
                theme === 'light'
                  ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <Sun className="w-4 h-4" /> Light Mode
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold ${
                theme === 'dark'
                  ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <Moon className="w-4 h-4" /> Dark Mode
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
        >
          <Save className="w-4 h-4" /> Save Preferences
        </button>
      </form>

      {/* Firebase Account Password */}
      {isPasswordUser && (
        <form
          onSubmit={handleAccountPasswordChange}
          className="p-6 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <h2 className="text-base font-bold">Change Account Login Password</h2>
          <p className="text-xs text-slate-500">
            Updates your Firebase authentication password (requires re-authentication).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="password"
              required
              value={currPass}
              onChange={(e) => setCurrPass(e.target.value)}
              placeholder="Current Account Password"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-sm outline-none"
            />
            <input
              type="password"
              required
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="New Account Password (min 8 chars)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-sm outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-xs font-semibold"
          >
            Update Account Password
          </button>
        </form>
      )}

      {/* Offline Cache Management */}
      <div className="p-6 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold">Offline Encrypted Cache</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Clear locally cached encrypted records from IndexedDB on this device.
          </p>
        </div>
        <button
          type="button"
          onClick={handleClearCache}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-semibold shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" /> Clear Cache
        </button>
      </div>
    </div>
  );
};

