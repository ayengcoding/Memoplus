import React, { useMemo, useRef, useState } from 'react';
import {
 Activity,
 AlertTriangle,
 Download,
 KeyRound,
 Lock,
 ShieldCheck,
 Eye,
  EyeOff,
  Upload,
  X,
} from 'lucide-react';
import { useVault } from '@/contexts/VaultContext';
import { useAuth } from '@/contexts/AuthContext';
import { evaluatePasswordStrength } from '@/utils/passwordStrength';
import { encryptJson, decryptJson, unlockVaultWithPassword, arrayBufferToBase64, base64ToArrayBuffer } from '@/services/encryption';
import { downloadAndDecryptDocument } from '@/services/documentService';
import type {
  CredentialData,
  CustomCategory,
  EncryptedPayload,
  IdCardData,
  NoteData,
  UserSettings,
  UserVaultKeyConfig,
  VaultCredential,
  VaultIdCard,
  VaultNote,
} from '@/types';

export const SecurityPage: React.FC = () => {
 const { user, profile, updateSettings } = useAuth();
  const {
    credentials,
    notes,
    idCards,
    documents,
    categories,
    activityLogs,
    lockVault,
    changeMasterPassword,
    addCredential,
    updateCredential,
    addNote,
    updateNote,
    addIdCard,
    updateIdCard,
    uploadDocument,
    updateDocument,
    addCustomCategory,
    getActiveDek,
    logActivity,
  } = useVault();

 const [currentMaster, setCurrentMaster] = useState('');
 const [newMaster, setNewMaster] = useState('');
 const [confirmMaster, setConfirmMaster] = useState('');
 const [masterMsg, setMasterMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
 const [busy, setBusy] = useState(false);
 const importInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingBackup, setPendingBackup] = useState<{
    encryptedData: EncryptedPayload;
    vaultKeyConfig: UserVaultKeyConfig;
  } | null>(null);
  const [backupPassword, setBackupPassword] = useState('');
  const [showBackupPass, setShowBackupPass] = useState(false);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);

   const activeCreds = useMemo(() => credentials.filter((c) => !c.deletedAt), [credentials]);
  const activeNotes = useMemo(() => notes.filter((n) => !n.deletedAt), [notes]);
  const activeIdCards = useMemo(() => idCards.filter((i) => !i.deletedAt), [idCards]);
  const activeDocs = useMemo(() => documents.filter((d) => !d.deletedAt), [documents]);

 const audit = useMemo(() => {
 const weakList = activeCreds.filter((c) => evaluatePasswordStrength(c.password).score <= 1);
 const map = new Map<string, typeof activeCreds>();
 for (const c of activeCreds) {
 if (!c.password) continue;
 const list = map.get(c.password) ?? [];
 list.push(c);
 map.set(c.password, list);
 }
 const reusedGroups = Array.from(map.values()).filter((g) => g.length > 1);
 const expiredList = activeCreds.filter((c) => c.expiresAt && c.expiresAt < Date.now());
 return { weakList, reusedGroups, expiredList };
 }, [activeCreds]);

 const handleChangeMaster = async (e: React.FormEvent) => {
 e.preventDefault();
 setMasterMsg(null);
 if (newMaster.length < 10) {
 setMasterMsg({ type: 'err', text: 'New master password must be at least 10 characters.' });
 return;
 }
 if (newMaster !== confirmMaster) {
 setMasterMsg({ type: 'err', text: 'New master passwords do not match.' });
 return;
 }
 setBusy(true);
 try {
 await changeMasterPassword(currentMaster, newMaster);
 setCurrentMaster('');
 setNewMaster('');
 setConfirmMaster('');
 setMasterMsg({
 type: 'ok',
 text: 'Master password updated! Your 256-bit DEK was re-wrapped locally.',
 });
 } catch (err) {
 setMasterMsg({
 type: 'err',
 text: err instanceof Error ? err.message : 'Failed to update master password.',
 });
 } finally {
 setBusy(false);
 }
 };

 const handleExportEncryptedBackup = async () => {
    const dek = getActiveDek();
    if (!dek) return;
    setMasterMsg(null);
    const exportedDocs: Array<{
      title?: string;
      name: string;
      mimeType: string;
      category: string;
      tags: string[];
      accentColor?: string;
      favorite: boolean;
      fileBase64: string;
    }> = [];
    for (const d of activeDocs) {
      try {
        const blob = await downloadAndDecryptDocument(d, dek);
        const buf = await blob.arrayBuffer();
        exportedDocs.push({
          title: d.title,
          name: d.name,
          mimeType: d.mimeType,
          category: d.category,
          tags: d.tags,
          accentColor: d.accentColor,
          favorite: d.favorite,
          fileBase64: arrayBufferToBase64(buf),
        });
      } catch {
        // Skip unreadable document binary
      }
    }

    let defaultCategoryColors: Record<string, string> | undefined;
    try {
      const rawColors = localStorage.getItem('memoplus_default_category_colors');
      if (rawColors) defaultCategoryColors = JSON.parse(rawColors) as Record<string, string>;
    } catch {
      // Ignore storage errors
    }

    const payload = await encryptJson(
      {
        exportedAt: Date.now(),
        account: user?.email,
        credentials: activeCreds,
        notes: activeNotes,
        idCards: activeIdCards,
        documents: exportedDocs,
        categories,
        defaultCategoryColors,
        settings: profile?.settings,
      },
      dek
    );
    const backup = {
      app: 'CORE_MEMORY',
      version: 2,
      vaultKeyConfig: profile?.vaultKeyConfig,
      encryptedData: payload,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `memo-plus-encrypted-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    await logActivity('vault_export', 'Exported full AES-256-GCM encrypted vault backup');
  };

  type BackupPayloadData = {
    credentials?: Array<CredentialData & Partial<VaultCredential>>;
    notes?: Array<NoteData & Partial<VaultNote>>;
    idCards?: Array<IdCardData & Partial<VaultIdCard>>;
    documents?: Array<{
      title?: string;
      name: string;
      mimeType: string;
      category?: string;
      tags?: string[];
      accentColor?: string;
      favorite?: boolean;
      fileBase64?: string;
    }>;
    categories?: CustomCategory[];
    defaultCategoryColors?: Record<string, string>;
    settings?: UserSettings;
  };

  const importDecryptedData = async (decrypted: BackupPayloadData) => {
    let importedCount = 0;
    let importedNotesCount = 0;
    let importedIdsCount = 0;
    let importedDocsCount = 0;

    for (const c of decrypted.credentials ?? []) {
      const created = await addCredential({
        title: c.title,
        url: c.url ?? '',
        username: c.username,
        password: c.password,
        category: c.category ?? 'Other',
        notes: c.notes ?? '',
        tags: c.tags ?? [],
        expiresAt: c.expiresAt ?? null,
        ...(c.accentColor ? { accentColor: c.accentColor } : {}),
        ...(c.cardPattern ? { cardPattern: c.cardPattern } : {}),
      });
      if (c.favorite) {
        await updateCredential({ ...created, favorite: true });
      }
      importedCount++;
    }

    for (const n of decrypted.notes ?? []) {
      const created = await addNote({
        title: n.title || 'Untitled Note',
        content: n.content ?? '',
        category: n.category ?? 'Other',
        tags: n.tags ?? [],
        ...(n.bgColor ? { bgColor: n.bgColor } : {}),
      });
      if (n.favorite || n.pinned || n.archived) {
        await updateNote({
          ...created,
          favorite: Boolean(n.favorite),
          pinned: Boolean(n.pinned),
          archived: Boolean(n.archived),
        });
      }
      importedNotesCount++;
    }

    for (const card of decrypted.idCards ?? []) {
      const created = await addIdCard({
        idType: card.idType,
        idNumber: card.idNumber,
        fullName: card.fullName,
        issuingAgency: card.issuingAgency ?? '',
        issueDate: card.issueDate ?? '',
        expiryDate: card.expiryDate ?? '',
        notes: card.notes ?? '',
        ...(card.cvv ? { cvv: card.cvv } : {}),
        ...(card.pin ? { pin: card.pin } : {}),
        ...(card.accentColor ? { accentColor: card.accentColor } : {}),
        ...(card.cardPattern ? { cardPattern: card.cardPattern } : {}),
        ...(card.frontImageBase64 ? { frontImageBase64: card.frontImageBase64 } : {}),
        ...(card.backImageBase64 ? { backImageBase64: card.backImageBase64 } : {}),
      });
      if (card.favorite) {
        await updateIdCard({ ...created, favorite: true });
      }
      importedIdsCount++;
    }

    for (const docItem of decrypted.documents ?? []) {
      if (!docItem.fileBase64) continue;
      const buf = base64ToArrayBuffer(docItem.fileBase64);
      const file = new File([buf], docItem.name, {
        type: docItem.mimeType || 'application/octet-stream',
      });
      const created = await uploadDocument(
        file,
        docItem.category ?? 'Other',
        docItem.tags ?? [],
        docItem.title || docItem.name
      );
      if (docItem.favorite || docItem.accentColor) {
        await updateDocument({
          ...created,
          favorite: Boolean(docItem.favorite),
          ...(docItem.accentColor ? { accentColor: docItem.accentColor } : {}),
        });
      }
      importedDocsCount++;
    }

    const existingCatNames = new Set(categories.map((c) => c.name.toLowerCase()));
    for (const cat of decrypted.categories ?? []) {
      if (cat.name && !existingCatNames.has(cat.name.toLowerCase())) {
        await addCustomCategory(cat.name, cat.color || '#6366f1');
        existingCatNames.add(cat.name.toLowerCase());
      }
    }

    if (decrypted.defaultCategoryColors) {
      try {
        const existingRaw = localStorage.getItem('memoplus_default_category_colors');
        const existing = existingRaw ? (JSON.parse(existingRaw) as Record<string, string>) : {};
        localStorage.setItem(
          'memoplus_default_category_colors',
          JSON.stringify({ ...existing, ...decrypted.defaultCategoryColors })
        );
      } catch {
        // Ignore storage errors
      }
    }

    if (decrypted.settings) {
      await updateSettings(decrypted.settings);
    }

    const totalImported = importedCount + importedNotesCount + importedIdsCount + importedDocsCount;
    await logActivity(
      'vault_import',
      `Imported ${importedCount} credential(s), ${importedNotesCount} note(s), ${importedIdsCount} ID(s), and ${importedDocsCount} document(s)`
    );
    setMasterMsg({
      type: 'ok',
      text: `Imported ${totalImported} item(s) (${importedCount} credential(s), ${importedNotesCount} note(s), ${importedIdsCount} ID(s), ${importedDocsCount} document(s)) plus categories & settings.`,
    });
  };

  const handleUnlockBackupImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingBackup || !backupPassword) return;
    setBackupBusy(true);
    setBackupError(null);
    try {
      const backupDek = await unlockVaultWithPassword(
        backupPassword,
        pendingBackup.vaultKeyConfig
      );
      const decrypted = await decryptJson<BackupPayloadData>(
        pendingBackup.encryptedData,
        backupDek
      );
      await importDecryptedData(decrypted);
      setPendingBackup(null);
      setBackupPassword('');
    } catch {
      setBackupError('Incorrect Master Password for this backup file.');
    } finally {
      setBackupBusy(false);
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const dek = getActiveDek();
    if (!file || !dek) return;
    setMasterMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        app?: string;
        vaultKeyConfig?: UserVaultKeyConfig;
        encryptedData?: EncryptedPayload;
        credentials?: CredentialData[];
        notes?: NoteData[];
        idCards?: IdCardData[];
      };
      if (parsed.encryptedData) {
        try {
          const decrypted = await decryptJson<BackupPayloadData>(parsed.encryptedData, dek);
          await importDecryptedData(decrypted);
        } catch {
          if (!parsed.vaultKeyConfig) {
            throw new Error('Failed to decrypt backup with your current vault key.');
          }
          setPendingBackup({
            encryptedData: parsed.encryptedData,
            vaultKeyConfig: parsed.vaultKeyConfig,
          });
          setBackupPassword('');
          setBackupError(null);
          return;
        }
      } else {
        await importDecryptedData({
          credentials: Array.isArray(parsed.credentials) ? parsed.credentials : [],
          notes: Array.isArray(parsed.notes) ? parsed.notes : [],
          idCards: Array.isArray(parsed.idCards) ? parsed.idCards : [],
        });
      }
    } catch (err) {
      setMasterMsg({
        type: 'err',
        text: err instanceof Error && err.message ? err.message : 'Failed to import backup. Ensure the file is valid and uses the right Master Password.',
      });
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

 return (
 <div className="space-y-6 animate-fade-in">
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
 <div>
 <h1 className="text-2xl font-bold">Security Center</h1>
 <p className="text-sm text-slate-500 dark:text-slate-400">
 Zero-knowledge cryptography status, password health audit, and encrypted backups
 </p>
 </div>
 <button
 onClick={lockVault}
 className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-navy-800 text-white text-xs font-semibold"
 >
 <Lock className="w-4 h-4" /> Lock Vault Now
 </button>
 </div>

 {/* Cryptographic Architecture Card */}
 <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 grid grid-cols-1 md:grid-cols-3 gap-4">
 <div className="flex items-start gap-3">
 <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
 <div>
 <p className="text-sm font-bold">AES-256-GCM Encryption</p>
 <p className="text-xs text-slate-500 mt-0.5">
 Unique 96-bit random IV per record. Plaintext never leaves your device.
 </p>
 </div>
 </div>
 <div className="flex items-start gap-3">
 <KeyRound className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
 <div>
 <p className="text-sm font-bold">PBKDF2-SHA256 (600,000)</p>
 <p className="text-xs text-slate-500 mt-0.5">
 High-iteration key derivation wraps your 256-bit DEK locally.
 </p>
 </div>
 </div>
 <div className="flex items-start gap-3">
 <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
 <div>
 <p className="text-sm font-bold">Zero-Knowledge Recovery</p>
 <p className="text-xs text-slate-500 mt-0.5">
 Losing both Master Password and Recovery Key permanently locks your data.
 </p>
 </div>
 </div>
 </div>

 {/* Password Health Audit */}
 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
 <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 ">
 <p className="text-xs font-medium text-slate-500">Weak Passwords</p>
 <p className="text-2xl font-bold mt-1 text-rose-500">{audit.weakList.length}</p>
 <div className="mt-3 space-y-1">
 {audit.weakList.slice(0, 3).map((c) => (
 <p key={c.id} className="text-xs text-slate-500 truncate">
 • {c.title}
 </p>
 ))}
 </div>
 </div>

 <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 ">
 <p className="text-xs font-medium text-slate-500">Reused Password Groups</p>
 <p className="text-2xl font-bold mt-1 text-amber-500">{audit.reusedGroups.length}</p>
 <div className="mt-3 space-y-1">
 {audit.reusedGroups.slice(0, 3).map((g, idx) => (
 <p key={idx} className="text-xs text-slate-500 truncate">
 • Shared across {g.map((x) => x.title).join(', ')}
 </p>
 ))}
 </div>
 </div>

 <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 ">
 <p className="text-xs font-medium text-slate-500">Expired Credentials</p>
 <p className="text-2xl font-bold mt-1 text-indigo-500">{audit.expiredList.length}</p>
 <div className="mt-3 space-y-1">
 {audit.expiredList.slice(0, 3).map((c) => (
 <p key={c.id} className="text-xs text-slate-500 truncate">
 • {c.title}
 </p>
 ))}
 </div>
 </div>
 </div>

 {/* Change Master Password + Encrypted Backup */}
 <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
 <form
 onSubmit={handleChangeMaster}
 className="p-6 rounded-2xl bg-white dark:bg-navy-900 space-y-4"
 >
 <h2 className="text-base font-bold">Change Master Password</h2>
 {masterMsg && (
 <div
 className={`p-3 rounded-xl text-xs ${masterMsg.type === 'ok'
 ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
 : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
 }`}
 >
 {masterMsg.text}
 </div>
 )}
 <input
 type="password"
 required
 value={currentMaster}
 onChange={(e) => setCurrentMaster(e.target.value)}
 placeholder="Current Master Password"
 className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none"
 />
 <input
 type="password"
 required
 value={newMaster}
 onChange={(e) => setNewMaster(e.target.value)}
 placeholder="New Master Password (min 10 chars)"
 className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none"
 />
 <input
 type="password"
 required
 value={confirmMaster}
 onChange={(e) => setConfirmMaster(e.target.value)}
 placeholder="Confirm New Master Password"
 className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none"
 />
 <button
 type="submit"
 disabled={busy}
 className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
 >
 {busy ? 'Re-wrapping Key...' : 'Update Master Password'}
 </button>
 </form>

 <div className="p-6 rounded-2xl bg-white dark:bg-navy-900 space-y-4 flex flex-col justify-between">
 <div>
 <h2 className="text-base font-bold">Encrypted Backup & Restore</h2>
 <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
 Export your vault as an AES-256-GCM encrypted JSON archive, or import credentials from
 a previous Memo+ backup.
 </p>
 </div>
 <div className="flex flex-wrap gap-3">
 <button
 type="button"
 onClick={handleExportEncryptedBackup}
 className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
 >
 <Download className="w-4 h-4" /> Export Encrypted Backup
 </button>
 <input
 ref={importInputRef}
 type="file"
 accept="application/json"
 onChange={handleImportBackup}
 className="hidden"
 />
 <button
 type="button"
 onClick={() => importInputRef.current?.click()}
 className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 hover:bg-slate-200 dark:hover:bg-navy-800 text-xs font-semibold transition-colors"
 >
 <Upload className="w-4 h-4" /> Import Backup
 </button>
 </div>
 </div>
 </div>

 {/* Activity History */}
 <div className="p-6 rounded-2xl bg-white dark:bg-navy-900 ">
 <div className="flex items-center gap-2 mb-4">
 <Activity className="w-4 h-4 text-indigo-500" />
 <h2 className="text-base font-bold">Recent Security Activity</h2>
 </div>
 {activityLogs.length === 0 ? (
 <p className="text-xs text-slate-500">No activity recorded yet.</p>
 ) : (
 <div className="space-y-2 max-h-64 overflow-y-auto">
 {activityLogs.map((log) => (
 <div
 key={log.id}
 className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-100 dark:bg-navy-850"
 >
 <span className="font-medium">{log.details}</span>
 <span className="text-slate-400 shrink-0 ml-3">
 {new Date(log.timestamp).toLocaleString()}
 </span>
 </div>
 ))}
 </div>
 )}
 </div>

      {pendingBackup && (
        <div
          className="fixed inset-0 !mt-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm sm:p-4"
          onClick={() => !backupBusy && setPendingBackup(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-navy-900 rounded-none sm:rounded-2xl p-6 space-y-5 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold">Unlock Encrypted Backup</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Backup created with a different vault key
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={backupBusy}
                onClick={() => setPendingBackup(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Enter the Master Password from the account where this backup was exported to decrypt and import its items into your current vault.
            </p>

            {backupError && (
              <div className="p-3 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs">
                {backupError}
              </div>
            )}

            <form onSubmit={handleUnlockBackupImport} className="space-y-4">
              <div className="relative">
                <input
                  type={showBackupPass ? 'text' : 'password'}
                  required
                  autoFocus
                  value={backupPassword}
                  onChange={(e) => setBackupPassword(e.target.value)}
                  placeholder="Enter backup Master Password"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowBackupPass((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label={showBackupPass ? 'Hide password' : 'Show password'}
                >
                  {showBackupPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={backupBusy}
                  onClick={() => setPendingBackup(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-navy-850 hover:bg-slate-200 dark:hover:bg-navy-800 text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={backupBusy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {backupBusy ? 'Decrypting...' : 'Unlock & Import'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
 </div>
 );
};

