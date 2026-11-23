import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { useVault } from '@/contexts/VaultContext';
import { useAuth } from '@/contexts/AuthContext';
import { logoutUser } from '@/firebase/auth';
import { evaluatePasswordStrength } from '@/utils/passwordStrength';
import { BrandLogo } from '@/components/common/BrandLogo';

export const VaultUnlockGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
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

  // One-time Recovery Key display after initial Master Password setup
  const [generatedRecoveryKey, setGeneratedRecoveryKey] = useState<string | null>(null);
  const [recoverySaved, setRecoverySaved] = useState(false);
  const [copiedRecovery, setCopiedRecovery] = useState(false);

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

  const handleDownloadRecovery = () => {
    if (!generatedRecoveryKey) return;
    const content = [
      'CORE MEMORY — EMERGENCY VAULT RECOVERY KEY',
      '==========================================',
      `Account: ${user?.email ?? 'Unknown'}`,
      `Created: ${new Date().toISOString()}`,
      '',
      'RECOVERY KEY:',
      generatedRecoveryKey,
      '',
      'IMPORTANT:',
      'Keep this key offline in a safe place. Core Memory uses zero-knowledge',
      'client-side encryption. We never store your Master Password or encryption keys.',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'core-memory-recovery-key.txt';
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
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-navy-950 p-4">
      <div className="w-full max-w-md bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-6 sm:p-8 animate-slide-up">
        <div className="flex items-center justify-between mb-6">
          <BrandLogo size="sm" />
          <button
            onClick={() => logoutUser()}
            className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
          >
            Sign out
          </button>
        </div>

        {generatedRecoveryKey ? (
          <div className="space-y-5">
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300">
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
              <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 font-mono text-xs break-all select-all text-slate-900 dark:text-indigo-300 leading-relaxed">
                {generatedRecoveryKey}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleCopyRecovery}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium hover:bg-slate-50 dark:hover:bg-navy-800 transition-colors"
              >
                {copiedRecovery ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                {copiedRecovery ? 'Copied' : 'Copy Key'}
              </button>
              <button
                type="button"
                onClick={handleDownloadRecovery}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium hover:bg-slate-50 dark:hover:bg-navy-800 transition-colors"
              >
                <Download className="w-4 h-4" />
                Download .txt
              </button>
            </div>

            <button
              type="button"
              disabled={!recoverySaved}
              onClick={() => setGeneratedRecoveryKey(null)}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all shadow-lg shadow-indigo-500/20"
            >
              I have saved my Recovery Key — Enter Vault
            </button>
          </div>
        ) : !hasMasterPassword ? (
          <form onSubmit={handleSetup} className="space-y-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                  Create Master Password
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Used to derive your AES-256-GCM encryption key locally
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-100 dark:bg-navy-950/70 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Your Master Password never leaves this device. If you lose both your Master Password
              and Recovery Key, your encrypted data cannot be recovered.
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Master Password (min 10 chars)
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  placeholder="Enter a strong master password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {password && (
                <div className="mt-2">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-500">Strength: {strength.label}</span>
                    <span className="text-slate-400">{strength.entropyBits} bits</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-200 dark:bg-navy-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${strength.color}`}
                      style={{ width: `${(strength.score + 1) * 20}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Confirm Master Password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                placeholder="Re-enter master password"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm transition-all shadow-lg shadow-indigo-500/20"
            >
              {busy ? 'Generating 256-bit Vault Key...' : 'Initialize Encrypted Vault'}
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
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs">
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
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 font-mono text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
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
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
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

            <button
              type="submit"
              disabled={busy || isDecrypting}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm transition-all shadow-lg shadow-indigo-500/20"
            >
              {busy || isDecrypting ? 'Deriving Key & Decrypting...' : 'Unlock Vault'}
            </button>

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

