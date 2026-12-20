import React, { useEffect, useRef, useState } from 'react';
import {
 AlertTriangle,
 Check,
 Copy,
 Download,
 Eye,
 EyeOff,
 Fingerprint,
 KeyRound,
 Lock,
} from 'lucide-react';
import {
 authenticateBiometric,
 clearBiometricSecret,
 getBiometricSecret,
 isBiometricAvailable,
 isBiometricEnabled,
 saveBiometricSecret,
} from '@/services/biometric';
import { useVault } from '@/contexts/VaultContext';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { useAuth } from '@/contexts/AuthContext';
import { logoutUser } from '@/firebase/auth';
import { evaluatePasswordStrength } from '@/utils/passwordStrength';

export const VaultUnlockGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
 const { user, loading, profileLoading } = useAuth();
 const {
 isUnlocked,
 hasMasterPassword,
 isDecrypting,
 setupMasterPassword,
 unlockVault,
 unlockWithRecovery,
 } = useVault();

 const [password, setPassword] = useState('');
 const [confirmPassword, setConfirmPassword] = useState('');
 const [recoveryInput, setRecoveryInput] = useState('');
 const [useRecoveryMode, setUseRecoveryMode] = useState(false);
 const [showPassword, setShowPassword] = useState(false);
 const [error, setError] = useState<string | null>(null);
 const [busy, setBusy] = useState(false);
 const [bioAvailable, setBioAvailable] = useState(false);
 const [enableBio, setEnableBio] = useState(false);
 const bioPromptedRef = useRef(false);

 useEffect(() => {
 isBiometricAvailable().then((avail) => {
 setBioAvailable(avail);
 if (avail && user && isBiometricEnabled(user.uid)) {
 setEnableBio(true);
 }
 });
 }, [user]);

 const handleBiometricUnlock = async () => {
 if (!user) return;
 const secret = getBiometricSecret(user.uid);
 if (!secret) return;
 setError(null);
 const ok = await authenticateBiometric('Unlock your Memo+ vault');
 if (!ok) return;
 setBusy(true);
 try {
 await unlockVault(secret);
 } catch {
 setError('Saved fingerprint password failed. Please enter your master password.');
 clearBiometricSecret(user.uid);
 setEnableBio(false);
 } finally {
 setBusy(false);
 }
 };

 useEffect(() => {
 if (isUnlocked) {
 bioPromptedRef.current = false;
 return;
 }
 if (
 !loading &&
 !profileLoading &&
 user &&
 hasMasterPassword &&
 !isUnlocked
 ) {
 const pendingPw = sessionStorage.getItem('memo_pending_unlock');
 if (pendingPw) {
 sessionStorage.removeItem('memo_pending_unlock');
 setBusy(true);
 unlockVault(pendingPw)
 .catch(() => {
 // Master password differs from login password; fall back to normal unlock
 })
 .finally(() => setBusy(false));
 return;
 }
 if (
 bioAvailable &&
 isBiometricEnabled(user.uid) &&
 !bioPromptedRef.current
 ) {
 bioPromptedRef.current = true;
 const timer = window.setTimeout(() => {
 handleBiometricUnlock();
 }, 150);
 return () => window.clearTimeout(timer);
 }
 }
 }, [loading, profileLoading, user, hasMasterPassword, isUnlocked, bioAvailable]);

 // One-time Recovery Key display after initial Master Password setup
 const [generatedRecoveryKey, setGeneratedRecoveryKey] = useState<string | null>(null);
 const [recoverySaved, setRecoverySaved] = useState(false);
 const [copiedRecovery, setCopiedRecovery] = useState(false);

 if (loading || profileLoading) {
 return (
 <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-navy-950 px-4">
 <div className="w-10 h-10 rounded-full border-2 border-brand-500/30 border-t-brand-500 animate-spin" />
 <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Loading your vault...</p>
 </div>
 );
 }

 if (isUnlocked && !generatedRecoveryKey) {
 return <>{children}</>;
 }

 const strength = evaluatePasswordStrength(password);

 const handleSetup = async (e: React.FormEvent) => {
 e.preventDefault();
 setError(null);
 if (password.length < 10) {
 setError('Master password must be at least 10 characters long.');
 return;
 }
 if (password !== confirmPassword) {
 setError('Master passwords do not match.');
 return;
 }
 setBusy(true);
 try {
 const recoveryKey = await setupMasterPassword(password);
 setGeneratedRecoveryKey(recoveryKey);
 setPassword('');
 setConfirmPassword('');
 } catch (err) {
 setError(err instanceof Error ? err.message : 'Failed to initialize vault.');
 } finally {
 setBusy(false);
 }
 };

 const handleUnlock = async (e: React.FormEvent) => {
 e.preventDefault();
 setError(null);
 setBusy(true);
 try {
 if (useRecoveryMode) {
 await unlockWithRecovery(recoveryInput.trim());
 setRecoveryInput('');
 } else {
 await unlockVault(password);
 if (user && bioAvailable) {
 if (enableBio) {
 saveBiometricSecret(user.uid, password);
 } else {
 clearBiometricSecret(user.uid);
 }
 }
 setPassword('');
 }
 } catch {
 setError(
 useRecoveryMode
 ? 'Invalid recovery key. Please verify all 64 characters.'
 : 'Incorrect master password. Unable to decrypt vault.'
 );
 } finally {
 setBusy(false);
 }
 };

 const handleDownloadRecovery = async () => {
 if (!generatedRecoveryKey) return;
 const content = [
 'MEMO+ — EMERGENCY VAULT RECOVERY KEY',
 '==========================================',
 `Account: ${user?.email ?? 'Unknown'}`,
 `Created: ${new Date().toISOString()}`,
 '',
 'RECOVERY KEY:',
 generatedRecoveryKey,
 '',
 'IMPORTANT:',
 'Keep this key offline in a safe place. Memo+ uses zero-knowledge',
 'client-side encryption. We never store your Master Password or encryption keys.',
 ].join('\n');
 if (Capacitor.isNativePlatform()) {
 const result = await Filesystem.writeFile({
 path: 'memo-plus-recovery-key.txt',
 data: content,
 directory: Directory.Cache,
 encoding: Encoding.UTF8,
 });
 await Share.share({
 title: 'Memo+ Recovery Key',
 url: result.uri,
 });
 setRecoverySaved(true);
 return;
 }
 const blob = new Blob([content], { type: 'text/plain' });
 const url = URL.createObjectURL(blob);
 const a = document.createElement('a');
 a.href = url;
 a.download = 'memo-plus-recovery-key.txt';
 a.click();
 URL.revokeObjectURL(url);
 setRecoverySaved(true);
 };

 const handleCopyRecovery = async () => {
 if (!generatedRecoveryKey) return;
 await navigator.clipboard.writeText(generatedRecoveryKey);
 setCopiedRecovery(true);
 setRecoverySaved(true);
 setTimeout(() => setCopiedRecovery(false), 2500);
 };

 return (
 <div
 className="min-h-screen w-full bg-cover bg-center bg-no-repeat flex flex-col justify-center px-6 py-10 text-white relative"
 style={{
 backgroundImage: "url('/vault-bg.jpg')",
 paddingTop: 'max(3rem, calc(env(safe-area-inset-top) + 1.5rem))',
 paddingBottom: 'max(2.5rem, calc(env(safe-area-inset-bottom) + 1.5rem))',
 }}
 >
 <div className="w-full max-w-sm mx-auto">
 <div className="flex items-center justify-between mb-7">
 <div className="flex items-center gap-1.5">
 <img
 src="/memoplus-logo-icon.png"
 alt="Memo+"
 className="h-9 w-auto object-contain drop-shadow-[0_4px_12px_rgba(236,72,153,0.4)]"
 />
 <span className="text-xl font-extrabold italic tracking-tight">
 Memo<span className="text-fuchsia-400">+</span>
 </span>
 </div>
 <button
 onClick={() => logoutUser()}
 className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
 >
 Sign out
 </button>
 </div>

 {generatedRecoveryKey ? (
 <div className="space-y-5">
 <div className="flex items-center gap-3 p-3.5 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300">
 <AlertTriangle className="w-5 h-5 shrink-0" />
 <p className="text-xs leading-relaxed">
 <strong>Save your Recovery Key now.</strong> This is the only time it will be
 displayed. If you forget your Master Password, only this key can recover your
 vault.
 </p>
 </div>

 <div>
 <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
 256-Bit Recovery Key
 </label>
 <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-navy-950 font-mono text-xs break-all select-all text-slate-900 dark:text-indigo-300 leading-relaxed">
 {generatedRecoveryKey}
 </div>
 </div>

 <div className="grid grid-cols-2 gap-3">
 <button
 type="button"
 onClick={handleCopyRecovery}
 className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-medium hover:bg-slate-50 dark:hover:bg-navy-800 transition-colors"
 >
 {copiedRecovery ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
 {copiedRecovery ? 'Copied' : 'Copy Key'}
 </button>
 <button
 type="button"
 onClick={handleDownloadRecovery}
 className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-medium hover:bg-slate-50 dark:hover:bg-navy-800 transition-colors"
 >
 <Download className="w-4 h-4" />
 Download .txt
 </button>
 </div>

 <button
 type="button"
 disabled={!recoverySaved}
 onClick={() => setGeneratedRecoveryKey(null)}
 className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all "
 >
 I have saved my Recovery Key — Enter Vault
 </button>
 </div>
 ) : !hasMasterPassword ? (
 <form onSubmit={handleSetup} className="space-y-4">
 <div className="flex items-center gap-3.5 mb-2">
 <img
 src="/vault-shield.png"
 alt="Master Password Shield"
 className="w-12 h-12 object-contain shrink-0 drop-shadow-[0_0_16px_rgba(236,72,153,0.45)]"
 />
 <div>
 <h1 className="text-xl font-bold text-white tracking-tight">
 Create Master Password
 </h1>
 <p className="text-xs text-purple-100/75 mt-0.5">
 Used to derive your AES-256-GCM encryption key locally
 </p>
 </div>
 </div>

 <div className="flex items-start gap-3 py-2.5 px-1 text-xs text-purple-100/80 leading-relaxed">
 <span className="w-5 h-5 rounded-full border border-rose-400/80 bg-rose-500/15 text-rose-400 flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">
 !
 </span>
 <span>
 Your Master Password never leaves this device. If you lose both your Master Password
 and Recovery Key, your encrypted data cannot be recovered.
 </span>
 </div>

 {error && (
 <div className="p-3 rounded-2xl bg-rose-500/20 border border-rose-400/40 text-rose-100 text-xs text-center backdrop-blur-md">
 {error}
 </div>
 )}

 <div>
 <label className="block text-xs font-semibold text-purple-100/90 mb-1.5 pl-1">
 Master Password (min 10 chars)
 </label>
 <div className="relative flex items-center">
 <Lock className="w-4 h-4 text-purple-200/80 absolute left-4 z-10 pointer-events-none" />
 <input
 type={showPassword ? 'text' : 'password'}
 required
 value={password}
 onChange={(e) => setPassword(e.target.value)}
 className="w-full pl-11 pr-11 py-3 rounded-full bg-white/10 border border-white/25 text-sm text-white placeholder-purple-200/65 backdrop-blur-md focus:outline-none focus:border-fuchsia-400 transition-colors"
 placeholder="Enter a strong master password"
 />
 <button
 type="button"
 onClick={() => setShowPassword((s) => !s)}
 className="absolute right-4 z-10 text-purple-200/80 hover:text-white"
 >
 {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
 </button>
 </div>
 {password && (
 <div className="mt-2 px-1">
 <div className="flex justify-between text-[11px] mb-1">
 <span className="text-purple-200/80">Strength: {strength.label}</span>
 <span className="text-purple-200/60">{strength.entropyBits} bits</span>
 </div>
 <div className="h-1.5 w-full bg-white/15 rounded-full overflow-hidden">
 <div
 className={`h-full transition-all ${strength.color}`}
 style={{ width: `${(strength.score + 1) * 20}%` }}
 />
 </div>
 </div>
 )}
 </div>

 <div>
 <label className="block text-xs font-semibold text-purple-100/90 mb-1.5 pl-1">
 Confirm Master Password
 </label>
 <div className="relative flex items-center">
 <Lock className="w-4 h-4 text-purple-200/80 absolute left-4 z-10 pointer-events-none" />
 <input
 type={showPassword ? 'text' : 'password'}
 required
 value={confirmPassword}
 onChange={(e) => setConfirmPassword(e.target.value)}
 className="w-full pl-11 pr-4 py-3 rounded-full bg-white/10 border border-white/25 text-sm text-white placeholder-purple-200/65 backdrop-blur-md focus:outline-none focus:border-fuchsia-400 transition-colors"
 placeholder="Re-enter master password"
 />
 </div>
 </div>

 <button
 type="submit"
 disabled={busy}
 className="w-full py-3.5 rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-rose-500 hover:opacity-95 active:scale-[0.99] disabled:opacity-50 text-white font-semibold text-sm shadow-lg shadow-pink-600/35 transition-all flex items-center justify-center gap-2 mt-2"
 >
 <KeyRound className="w-4 h-4" />
 <span>{busy ? 'Generating 256-bit Vault Key...' : 'Initialize Encrypted Vault'}</span>
 </button>
 </form>
 ) : (
 <form onSubmit={handleUnlock} className="space-y-4">
 <div className="flex items-center gap-3 mb-2">
 <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
 {useRecoveryMode ? <KeyRound className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
 </div>
 <div>
 <h1 className="text-lg font-bold text-slate-900 dark:text-white">
 {useRecoveryMode ? 'Unlock with Recovery Key' : 'Vault Locked'}
 </h1>
 <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[240px]">
 {user?.email}
 </p>
 </div>
 </div>

 {error && (
 <div className="p-3 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs">
 {error}
 </div>
 )}

 {useRecoveryMode ? (
 <div>
 <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
 256-Bit Recovery Key
 </label>
 <textarea
 rows={3}
 required
 value={recoveryInput}
 onChange={(e) => setRecoveryInput(e.target.value)}
 className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 font-mono text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
 placeholder="XXXX-XXXX-XXXX-XXXX-..."
 />
 </div>
 ) : (
 <div>
 <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
 Master Password
 </label>
 <div className="relative">
 <input
 type={showPassword ? 'text' : 'password'}
 required
 autoFocus
 value={password}
 onChange={(e) => setPassword(e.target.value)}
 className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-slate-100 dark:bg-navy-850 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
 placeholder="Enter your master password"
 />
 <button
 type="button"
 onClick={() => setShowPassword((s) => !s)}
 className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
 >
 {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
 </button>
 </div>
 </div>
 )}

 {bioAvailable && !useRecoveryMode && (
 <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
 <input
 type="checkbox"
 checked={enableBio}
 onChange={(e) => setEnableBio(e.target.checked)}
 className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
 />
 Enable Fingerprint Unlock
 </label>
 )}

 <button
 type="submit"
 disabled={busy || isDecrypting}
 className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm transition-all "
 >
 {busy || isDecrypting ? 'Deriving Key & Decrypting...' : 'Unlock Vault'}
 </button>

 {bioAvailable && user && isBiometricEnabled(user.uid) && !useRecoveryMode && (
 <button
 type="button"
 onClick={handleBiometricUnlock}
 disabled={busy || isDecrypting}
 className="w-full py-2.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 font-medium text-sm flex items-center justify-center gap-2 transition-all"
 >
 <Fingerprint className="w-4 h-4" />
 Unlock with Fingerprint
 </button>
 )}

 <button
 type="button"
 onClick={() => {
 setUseRecoveryMode((m) => !m);
 setError(null);
 }}
 className="w-full text-center text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline pt-1"
 >
 {useRecoveryMode ? 'Use Master Password instead' : 'Forgot Master Password? Use Recovery Key'}
 </button>
 </form>
 )}
 </div>
 </div>
 );
};

