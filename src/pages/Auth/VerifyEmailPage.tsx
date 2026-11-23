import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, RefreshCw } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useAuth } from '@/contexts/AuthContext';
import { logoutUser, resendVerificationEmail } from '@/firebase/auth';

export const VerifyEmailPage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleCheck = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await refreshProfile();
      if (user?.emailVerified) {
        navigate('/dashboard');
      } else {
        setMessage('Email is not verified yet. Please click the link in your inbox.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (!user) return;
    setBusy(true);
    try {
      await resendVerificationEmail(user);
      setMessage('Verification email sent! Check your inbox and spam folder.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to send email right now.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-navy-950 p-4">
      <div className="w-full max-w-md bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-6 sm:p-8 text-center space-y-5">
        <div className="flex justify-center">
          <BrandLogo size="md" />
        </div>
        <div className="w-12 h-12 mx-auto rounded-full bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
          <Mail className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Verify your email</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
            We sent a verification email to <strong>{user?.email}</strong>. Verify your email before
            accessing your vault.
          </p>
        </div>

        {message && (
          <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-600 dark:text-indigo-300">
            {message}
          </div>
        )}

        <div className="space-y-3">
          <button
            onClick={handleCheck}
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
            I&apos;ve Verified My Email
          </button>
          <button
            onClick={handleResend}
            disabled={busy}
            className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium hover:bg-slate-50 dark:hover:bg-navy-800"
          >
            Resend Verification Email
          </button>
          <button
            onClick={() => logoutUser()}
            className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
};

