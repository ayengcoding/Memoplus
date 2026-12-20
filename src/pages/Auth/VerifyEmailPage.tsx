import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { logoutUser, resendVerificationEmail } from '@/firebase/auth';
import { formatAuthError } from '@/utils/authErrors';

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
        setMessage('Email is not verified yet. Please click the link in your inbox or spam folder.');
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
      setMessage(formatAuthError(err, 'Unable to send email right now.'));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logoutUser();
    } finally {
      navigate('/login', { replace: true });
    }
  };

  return (
    <div
      className="min-h-screen w-full bg-cover bg-center bg-no-repeat flex flex-col justify-center px-6 py-10 text-white relative"
      style={{
        backgroundImage: "url('/verify-bg.jpg')",
        paddingTop: 'max(3rem, calc(env(safe-area-inset-top) + 1.5rem))',
        paddingBottom: 'max(2.5rem, calc(env(safe-area-inset-bottom) + 1.5rem))',
      }}
    >
      <div className="w-full max-w-sm mx-auto text-center space-y-6">
        {/* Brand Logo */}
        <div className="flex items-center justify-center gap-1.5">
          <img
            src="/memoplus-logo-icon.png"
            alt="Memo+"
            className="h-10 w-auto object-contain drop-shadow-[0_4px_16px_rgba(236,72,153,0.45)]"
          />
          <span className="text-2xl font-extrabold italic tracking-tight">
            Memo<span className="text-fuchsia-400">+</span>
          </span>
        </div>

        {/* Glowing Mail Icon */}
        <div className="w-16 h-16 mx-auto rounded-full bg-fuchsia-500/15 border border-fuchsia-400/50 shadow-[0_0_25px_rgba(236,72,153,0.4)] flex items-center justify-center">
          <Mail className="w-7 h-7 text-white" />
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight">Verify your email</h1>
          <p className="text-xs text-purple-100/75 mt-2 leading-relaxed px-2">
            We sent a verification email to{' '}
            <strong className="text-white font-semibold">{user?.email}</strong>. Verify your email
            before accessing your vault.
          </p>
        </div>

        {message && (
          <div className="p-3 rounded-2xl bg-white/10 border border-white/20 text-xs text-purple-100 backdrop-blur-md">
            {message}
          </div>
        )}

        <div className="space-y-4 pt-1">
          <button
            onClick={handleCheck}
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-rose-500 hover:opacity-95 active:scale-[0.99] text-white font-semibold text-sm shadow-lg shadow-pink-600/35 transition-all disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
            <span>I&apos;ve Verified My Email</span>
          </button>

          <button
            onClick={handleResend}
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-white hover:text-fuchsia-300 transition-colors disabled:opacity-60"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Resend Verification Email</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="text-xs text-purple-200/70 hover:text-white transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
};
