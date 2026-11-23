import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useAuth } from './AuthContext';
import {
  createVaultKeySetup,
  rewrapVaultKeyWithNewPassword,
  unlockVaultWithPassword,
  unlockVaultWithRecoveryKey,
} from '@/services/encryption';
import {
  decryptVaultRecords,
  loadEncryptedVault,
  permanentlyDeleteCredential,
  saveVaultCredential,
} from '@/services/vaultService';
import {
  decryptNoteRecords,
  loadEncryptedNotes,
  permanentlyDeleteNote,
  saveVaultNote,
} from '@/services/notesService';
import {
  decryptDocumentRecords,
  encryptAndUploadDocument,
  loadEncryptedDocuments,
  permanentlyDeleteDocument,
  updateDocumentRecord,
} from '@/services/documentService';
import {
  decryptIdRecords,
  loadEncryptedIds,
  permanentlyDeleteIdCard,
  saveVaultIdCard,
} from '@/services/idService';
import {
  deleteCollectionRecord,
  fetchActivityLogs,
  fetchCollectionRecords,
  recordActivityLog,
  saveUserProfile,
  upsertCollectionRecord,
} from '@/firebase/firestore';
import {
  cacheEncryptedRecords,
  getCachedEncryptedRecords,
  getSyncQueue,
  removeSyncItem,
} from '@/services/indexedDb';
import type {
  ActivityLogEntry,
  CredentialData,
  CustomCategory,
  IdCardData,
  NoteData,
  UserProfile,
  VaultCredential,
  VaultDocument,
  VaultIdCard,
  VaultNote,
} from '@/types';

interface VaultContextValue {
  isUnlocked: boolean;
  hasMasterPassword: boolean;
  isDecrypting: boolean;
  isOnline: boolean;
  pendingSyncCount: number;
  credentials: VaultCredential[];
  notes: VaultNote[];
  documents: VaultDocument[];
  idCards: VaultIdCard[];
  categories: CustomCategory[];
  activityLogs: ActivityLogEntry[];
  clipboardStatus: string | null;
  setupMasterPassword: (masterPassword: string) => Promise<string>;
  unlockVault: (masterPassword: string) => Promise<void>;
  unlockWithRecovery: (recoveryKey: string) => Promise<void>;
  changeMasterPassword: (currentMasterPassword: string, newMasterPassword: string) => Promise<void>;
  lockVault: () => void;
  copyToClipboard: (text: string, label?: string) => Promise<void>;
  addCredential: (data: CredentialData) => Promise<VaultCredential>;
  updateCredential: (cred: VaultCredential) => Promise<void>;
  trashCredential: (id: string) => Promise<void>;
  restoreCredential: (id: string) => Promise<void>;
  deleteCredentialForever: (id: string) => Promise<void>;
  toggleCredentialFavorite: (id: string) => Promise<void>;
  addNote: (data: NoteData) => Promise<VaultNote>;
  updateNote: (note: VaultNote) => Promise<void>;
  trashNote: (id: string) => Promise<void>;
  restoreNote: (id: string) => Promise<void>;
  deleteNoteForever: (id: string) => Promise<void>;
  uploadDocument: (
    file: File,
    category: string,
    tags: string[],
    title?: string
  ) => Promise<VaultDocument>;
  updateDocument: (doc: VaultDocument) => Promise<void>;
  trashDocument: (id: string) => Promise<void>;
  restoreDocument: (id: string) => Promise<void>;
  deleteDocumentForever: (id: string) => Promise<void>;
  addIdCard: (data: IdCardData) => Promise<VaultIdCard>;
  updateIdCard: (card: VaultIdCard) => Promise<void>;
  trashIdCard: (id: string) => Promise<void>;
  restoreIdCard: (id: string) => Promise<void>;
  deleteIdCardForever: (id: string) => Promise<void>;
  toggleIdCardFavorite: (id: string) => Promise<void>;
  addCustomCategory: (name: string, color: string) => Promise<void>;
  deleteCustomCategory: (id: string) => Promise<void>;
  getActiveDek: () => CryptoKey | null;
  refreshVaultData: () => Promise<void>;
  logActivity: (action: ActivityLogEntry['action'], details: string) => Promise<void>;
}

const VaultContext = createContext<VaultContextValue | undefined>(undefined);

export const VaultProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, updateProfileState } = useAuth();
  const [dek, setDek] = useState<CryptoKey | null>(null);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingSyncCount, setPendingSyncCount] = useState(0);

  const [credentials, setCredentials] = useState<VaultCredential[]>([]);
  const [notes, setNotes] = useState<VaultNote[]>([]);
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [idCards, setIdCards] = useState<VaultIdCard[]>([]);
  const [categories, setCategories] = useState<CustomCategory[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>([]);
  const [clipboardStatus, setClipboardStatus] = useState<string | null>(null);

  const clipboardTimerRef = useRef<number | null>(null);
  const autoLockTimerRef = useRef<number | null>(null);

  const hasMasterPassword = Boolean(profile?.vaultKeyConfig);
  const isUnlocked = Boolean(dek);

  const logActivity = useCallback(
    async (action: ActivityLogEntry['action'], details: string) => {
      if (!user || !navigator.onLine) return;
      const entry: ActivityLogEntry = {
        id: crypto.randomUUID(),
        action,
        details,
        userAgent: navigator.userAgent,
        timestamp: Date.now(),
      };
      setActivityLogs((prev) => [entry, ...prev].slice(0, 50));
      recordActivityLog(user.uid, entry).catch(() => {});
    },
    [user]
  );

  const lockVault = useCallback(() => {
    setDek(null);
    setCredentials([]);
    setNotes([]);
    setDocuments([]);
    setCategories([]);
    if (user && navigator.onLine) {
      recordActivityLog(user.uid, {
        id: crypto.randomUUID(),
        action: 'vault_lock',
        details: 'Vault locked',
        userAgent: navigator.userAgent,
        timestamp: Date.now(),
      }).catch(() => {});
    }
  }, [user]);

  // Lock vault when user logs out
  useEffect(() => {
    if (!user) {
      setDek(null);
      setCredentials([]);
      setNotes([]);
      setDocuments([]);
      setCategories([]);
      setActivityLogs([]);
    }
  }, [user]);

  // Online/offline listeners & sync queue flush
  const flushSyncQueue = useCallback(async () => {
    if (!user || !navigator.onLine) return;
    const queue = await getSyncQueue(user.uid);
    setPendingSyncCount(queue.length);
    for (const item of queue) {
      try {
        if (item.collection === 'activity') continue;
        if (item.operation === 'set' && item.data) {
          await upsertCollectionRecord(user.uid, item.collection, item.data as { id: string });
        } else if (item.operation === 'delete') {
          await deleteCollectionRecord(user.uid, item.collection, item.docId);
        }
        await removeSyncItem(item.id);
      } catch {
        // Keep in queue for next retry
      }
    }
    const remaining = await getSyncQueue(user.uid);
    setPendingSyncCount(remaining.length);
  }, [user]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      flushSyncQueue();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [flushSyncQueue]);

  // Auto-lock on inactivity
  useEffect(() => {
    const minutes = profile?.settings?.autoLockMinutes ?? 5;
    if (!isUnlocked || minutes <= 0) return;

    const resetTimer = () => {
      if (autoLockTimerRef.current) {
        window.clearTimeout(autoLockTimerRef.current);
      }
      autoLockTimerRef.current = window.setTimeout(() => {
        lockVault();
      }, minutes * 60 * 1000);
    };

    const events = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      if (autoLockTimerRef.current) window.clearTimeout(autoLockTimerRef.current);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [isUnlocked, profile?.settings?.autoLockMinutes, lockVault]);

  const loadAndDecryptAll = useCallback(
    async (activeDek: CryptoKey) => {
      if (!user) return;
      setIsDecrypting(true);
      try {
        const [encVault, encNotes, encDocs, encIds] = await Promise.all([
          loadEncryptedVault(user.uid),
          loadEncryptedNotes(user.uid),
          loadEncryptedDocuments(user.uid),
          loadEncryptedIds(user.uid),
        ]);

        const [decVault, decNotes, decDocs, decIds] = await Promise.all([
          decryptVaultRecords(encVault, activeDek),
          decryptNoteRecords(encNotes, activeDek),
          decryptDocumentRecords(encDocs, activeDek),
          decryptIdRecords(encIds, activeDek),
        ]);

        setCredentials(decVault);
        setNotes(decNotes);
        setDocuments(decDocs);
        setIdCards(decIds);

        if (navigator.onLine) {
          try {
            const [cats, logs] = await Promise.all([
              fetchCollectionRecords<CustomCategory>(user.uid, 'categories'),
              fetchActivityLogs(user.uid),
            ]);
            setCategories(cats);
            await cacheEncryptedRecords('categories', user.uid, cats);
            setActivityLogs(logs);
          } catch {
            const cachedCats = await getCachedEncryptedRecords<CustomCategory>(
              'categories',
              user.uid
            );
            setCategories(cachedCats);
          }
        } else {
          const cachedCats = await getCachedEncryptedRecords<CustomCategory>(
            'categories',
            user.uid
          );
          setCategories(cachedCats);
        }

        await flushSyncQueue();
      } finally {
        setIsDecrypting(false);
      }
    },
    [user, flushSyncQueue]
  );

  const setupMasterPassword = useCallback(
    async (masterPassword: string): Promise<string> => {
      if (!user) throw new Error('User not authenticated');
      const now = Date.now();
      const baseProfile: UserProfile = profile ?? {
        uid: user.uid,
        email: user.email ?? '',
        displayName: user.displayName ?? user.email?.split('@')[0] ?? 'User',
        photoURL: user.photoURL ?? undefined,
        emailVerified: user.emailVerified,
        settings: {
          autoLockMinutes: 5,
          clipboardClearSeconds: 30,
          theme: 'dark',
          biometricEnabled: false,
        },
        createdAt: now,
        updatedAt: now,
      };
      const { config, dek: newDek, recoveryKey } = await createVaultKeySetup(masterPassword);
      const updatedProfile: UserProfile = {
        ...baseProfile,
        vaultKeyConfig: config,
        updatedAt: Date.now(),
      };
      try {
        await saveUserProfile(updatedProfile);
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('firestore')) {
          throw new Error(
            'Firestore permission denied or database not created. Enable Cloud Firestore and publish firestore.rules in Firebase Console.'
          );
        }
        throw err;
      }
      updateProfileState(updatedProfile);
      setDek(newDek);
      await loadAndDecryptAll(newDek);
      await logActivity('vault_unlock', 'Master password configured and vault initialized');
      return recoveryKey;
    },
    [user, profile, updateProfileState, loadAndDecryptAll, logActivity]
  );

  const unlockVault = useCallback(
    async (masterPassword: string) => {
      if (!profile?.vaultKeyConfig) {
        throw new Error('Master password has not been set up yet.');
      }
      const unlockedDek = await unlockVaultWithPassword(masterPassword, profile.vaultKeyConfig);
      setDek(unlockedDek);
      await loadAndDecryptAll(unlockedDek);
      await logActivity('vault_unlock', 'Vault unlocked with Master Password');
    },
    [profile, loadAndDecryptAll, logActivity]
  );

  const unlockWithRecovery = useCallback(
    async (recoveryKey: string) => {
      if (!profile?.vaultKeyConfig) {
        throw new Error('Vault configuration not found.');
      }
      const unlockedDek = await unlockVaultWithRecoveryKey(recoveryKey, profile.vaultKeyConfig);
      setDek(unlockedDek);
      await loadAndDecryptAll(unlockedDek);
      await logActivity('vault_unlock', 'Vault unlocked with Recovery Key');
    },
    [profile, loadAndDecryptAll, logActivity]
  );

  const changeMasterPassword = useCallback(
    async (currentMasterPassword: string, newMasterPassword: string) => {
      if (!profile?.vaultKeyConfig || !user) {
        throw new Error('Vault not configured.');
      }
      const verifiedDek = await unlockVaultWithPassword(
        currentMasterPassword,
        profile.vaultKeyConfig
      );
      const newConfig = await rewrapVaultKeyWithNewPassword(
        verifiedDek,
        newMasterPassword,
        profile.vaultKeyConfig
      );
      const updatedProfile: UserProfile = {
        ...profile,
        vaultKeyConfig: newConfig,
        updatedAt: Date.now(),
      };
      await saveUserProfile(updatedProfile);
      updateProfileState(updatedProfile);
      setDek(verifiedDek);
      await logActivity('master_password_change', 'Master password updated');
    },
    [profile, user, updateProfileState, logActivity]
  );

  const copyToClipboard = useCallback(
    async (text: string, label = 'Copied to clipboard') => {
      await navigator.clipboard.writeText(text);
      const clearSecs = profile?.settings?.clipboardClearSeconds ?? 30;
      setClipboardStatus(
        clearSecs > 0 ? `${label} (auto-clears in ${clearSecs}s)` : label
      );

      if (clipboardTimerRef.current) {
        window.clearTimeout(clipboardTimerRef.current);
      }

      if (clearSecs > 0) {
        clipboardTimerRef.current = window.setTimeout(async () => {
          try {
            const current = await navigator.clipboard.readText().catch(() => null);
            if (current === text || current === null) {
              await navigator.clipboard.writeText('').catch(() => {});
            }
          } catch {
            // Clipboard write requires focus in some browsers
          }
          setClipboardStatus(null);
        }, clearSecs * 1000);
      } else {
        clipboardTimerRef.current = window.setTimeout(() => setClipboardStatus(null), 3000);
      }
    },
    [profile?.settings?.clipboardClearSeconds]
  );

  // Credential CRUD
  const addCredential = useCallback(
    async (data: CredentialData): Promise<VaultCredential> => {
      if (!user || !dek) throw new Error('Vault is locked');
      const now = Date.now();
      const cred: VaultCredential = {
        id: crypto.randomUUID(),
        ...data,
        favorite: false,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      setCredentials((prev) => [cred, ...prev]);
      saveVaultCredential(user.uid, dek, cred).catch(() => {});
      logActivity('credential_create', `Added credential: ${cred.title}`).catch(() => {});
      return cred;
    },
    [user, dek, logActivity]
  );

  const updateCredential = useCallback(
    async (cred: VaultCredential) => {
      if (!user || !dek) throw new Error('Vault is locked');
      const updated = { ...cred, updatedAt: Date.now() };
      setCredentials((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      saveVaultCredential(user.uid, dek, updated).catch(() => {});
      logActivity('credential_update', `Updated credential: ${updated.title}`).catch(() => {});
    },
    [user, dek, logActivity]
  );

  const trashCredential = useCallback(
    async (id: string) => {
      const target = credentials.find((c) => c.id === id);
      if (!target) return;
      await updateCredential({ ...target, deletedAt: Date.now() });
    },
    [credentials, updateCredential]
  );

  const restoreCredential = useCallback(
    async (id: string) => {
      const target = credentials.find((c) => c.id === id);
      if (!target) return;
      await updateCredential({ ...target, deletedAt: null });
    },
    [credentials, updateCredential]
  );

  const deleteCredentialForever = useCallback(
    async (id: string) => {
      if (!user) return;
      setCredentials((prev) => prev.filter((c) => c.id !== id));
      permanentlyDeleteCredential(user.uid, id).catch(() => {});
      logActivity('credential_delete', 'Permanently deleted credential').catch(() => {});
    },
    [user, logActivity]
  );

  const toggleCredentialFavorite = useCallback(
    async (id: string) => {
      const target = credentials.find((c) => c.id === id);
      if (!target) return;
      await updateCredential({ ...target, favorite: !target.favorite });
    },
    [credentials, updateCredential]
  );

  // Notes CRUD
  const addNote = useCallback(
    async (data: NoteData): Promise<VaultNote> => {
      if (!user || !dek) throw new Error('Vault is locked');
      const now = Date.now();
      const note: VaultNote = {
        id: crypto.randomUUID(),
        ...data,
        favorite: false,
        pinned: false,
        archived: false,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      setNotes((prev) => [note, ...prev]);
      saveVaultNote(user.uid, dek, note).catch(() => {});
      logActivity('note_create', `Created note: ${note.title || 'Untitled'}`).catch(() => {});
      return note;
    },
    [user, dek, logActivity]
  );

  const updateNote = useCallback(
    async (note: VaultNote) => {
      if (!user || !dek) throw new Error('Vault is locked');
      const updated = { ...note, updatedAt: Date.now() };
      setNotes((prev) =>
        prev
          .map((n) => (n.id === updated.id ? updated : n))
          .sort((a, b) => {
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
            return b.updatedAt - a.updatedAt;
          })
      );
      saveVaultNote(user.uid, dek, updated).catch(() => {});
    },
    [user, dek]
  );

  const trashNote = useCallback(
    async (id: string) => {
      const target = notes.find((n) => n.id === id);
      if (!target) return;
      await updateNote({ ...target, deletedAt: Date.now(), pinned: false });
      logActivity('note_delete', `Moved note to trash: ${target.title || 'Untitled'}`).catch(() => {});
    },
    [notes, updateNote, logActivity]
  );

  const restoreNote = useCallback(
    async (id: string) => {
      const target = notes.find((n) => n.id === id);
      if (!target) return;
      await updateNote({ ...target, deletedAt: null });
    },
    [notes, updateNote]
  );

  const deleteNoteForever = useCallback(
    async (id: string) => {
      if (!user) return;
      setNotes((prev) => prev.filter((n) => n.id !== id));
      permanentlyDeleteNote(user.uid, id).catch(() => {});
      logActivity('note_delete', 'Permanently deleted note').catch(() => {});
    },
    [user, logActivity]
  );

  // Documents CRUD
  const uploadDocument = useCallback(
    async (
      file: File,
      category: string,
      tags: string[],
      title?: string
    ): Promise<VaultDocument> => {
      if (!user || !dek) throw new Error('Vault is locked');
      const docItem = await encryptAndUploadDocument(user.uid, dek, file, category, tags, title);
      setDocuments((prev) => [docItem, ...prev]);
      await logActivity('document_upload', `Encrypted & uploaded: ${docItem.name}`);
      return docItem;
    },
    [user, dek, logActivity]
  );

  const updateDocument = useCallback(
    async (docItem: VaultDocument) => {
      if (!user || !dek) throw new Error('Vault is locked');
      const updated = { ...docItem, updatedAt: Date.now() };
      setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      updateDocumentRecord(user.uid, dek, updated).catch(() => {});
    },
    [user, dek]
  );

  const trashDocument = useCallback(
    async (id: string) => {
      const target = documents.find((d) => d.id === id);
      if (!target) return;
      await updateDocument({ ...target, deletedAt: Date.now() });
    },
    [documents, updateDocument]
  );

  const restoreDocument = useCallback(
    async (id: string) => {
      const target = documents.find((d) => d.id === id);
      if (!target) return;
      await updateDocument({ ...target, deletedAt: null });
    },
    [documents, updateDocument]
  );

  const deleteDocumentForever = useCallback(
    async (id: string) => {
      if (!user) return;
      const target = documents.find((d) => d.id === id);
      if (!target) return;
      await permanentlyDeleteDocument(user.uid, target);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      await logActivity('document_delete', `Permanently deleted document: ${target.name}`);
    },
    [user, documents, logActivity]
  );

  // ID Cards CRUD
  const addIdCard = useCallback(
    async (data: IdCardData): Promise<VaultIdCard> => {
      if (!user || !dek) throw new Error('Vault is locked');
      const now = Date.now();
      const card: VaultIdCard = {
        id: crypto.randomUUID(),
        ...data,
        favorite: false,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      setIdCards((prev) => [card, ...prev]);
      saveVaultIdCard(user.uid, dek, card).catch(() => {});
      return card;
    },
    [user, dek]
  );

  const updateIdCard = useCallback(
    async (card: VaultIdCard) => {
      if (!user || !dek) throw new Error('Vault is locked');
      const updated = { ...card, updatedAt: Date.now() };
      setIdCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      saveVaultIdCard(user.uid, dek, updated).catch(() => {});
    },
    [user, dek]
  );

  const trashIdCard = useCallback(
    async (id: string) => {
      const target = idCards.find((c) => c.id === id);
      if (!target) return;
      await updateIdCard({ ...target, deletedAt: Date.now() });
    },
    [idCards, updateIdCard]
  );

  const restoreIdCard = useCallback(
    async (id: string) => {
      const target = idCards.find((c) => c.id === id);
      if (!target) return;
      await updateIdCard({ ...target, deletedAt: null });
    },
    [idCards, updateIdCard]
  );

  const deleteIdCardForever = useCallback(
    async (id: string) => {
      if (!user) return;
      setIdCards((prev) => prev.filter((c) => c.id !== id));
      permanentlyDeleteIdCard(user.uid, id).catch(() => {});
    },
    [user]
  );

  const toggleIdCardFavorite = useCallback(
    async (id: string) => {
      const target = idCards.find((c) => c.id === id);
      if (!target) return;
      await updateIdCard({ ...target, favorite: !target.favorite });
    },
    [idCards, updateIdCard]
  );

  // Categories
  const addCustomCategory = useCallback(
    async (name: string, color: string) => {
      if (!user) return;
      const cat: CustomCategory = {
        id: crypto.randomUUID(),
        name: name.trim(),
        color,
        createdAt: Date.now(),
      };
      setCategories((prev) => [...prev, cat]);
      if (navigator.onLine) {
        await upsertCollectionRecord(user.uid, 'categories', cat);
      }
    },
    [user]
  );

  const deleteCustomCategory = useCallback(
    async (id: string) => {
      if (!user) return;
      setCategories((prev) => prev.filter((c) => c.id !== id));
      if (navigator.onLine) {
        await deleteCollectionRecord(user.uid, 'categories', id);
      }
    },
    [user]
  );

  const refreshVaultData = useCallback(async () => {
    if (dek) await loadAndDecryptAll(dek);
  }, [dek, loadAndDecryptAll]);

  return (
    <VaultContext.Provider
      value={{
        isUnlocked,
        hasMasterPassword,
        isDecrypting,
        isOnline,
        pendingSyncCount,
        credentials,
        notes,
        documents,
        idCards,
        categories,
        activityLogs,
        clipboardStatus,
        setupMasterPassword,
        unlockVault,
        unlockWithRecovery,
        changeMasterPassword,
        lockVault,
        copyToClipboard,
        addCredential,
        updateCredential,
        trashCredential,
        restoreCredential,
        deleteCredentialForever,
        toggleCredentialFavorite,
        addNote,
        updateNote,
        trashNote,
        restoreNote,
        deleteNoteForever,
        uploadDocument,
        updateDocument,
        trashDocument,
        restoreDocument,
        deleteDocumentForever,
        addIdCard,
        updateIdCard,
        trashIdCard,
        restoreIdCard,
        deleteIdCardForever,
        toggleIdCardFavorite,
        addCustomCategory,
        deleteCustomCategory,
        getActiveDek: () => dek,
        refreshVaultData,
        logActivity,
      }}
    >
      {children}
    </VaultContext.Provider>
  );
};

export function useVault(): VaultContextValue {
  const ctx = useContext(VaultContext);
  if (!ctx) throw new Error('useVault must be used within VaultProvider');
  return ctx;
}

