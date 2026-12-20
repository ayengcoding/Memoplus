import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Fingerprint, Lock, LogIn, Mail } from 'lucide-react';
import { loginWithEmail, loginWithGoogle } from '@/firebase/auth';
import { useAuth } from '@/contexts/AuthContext';
import { formatAuthError } from '@/utils/authErrors';
import { authenticateBiometric, isBiometricAvailable } from '@/services/biometric';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [bioAvailable, setBioAvailable] = useState(false);

  useEffect(() => {
    isBiometricAvailable().then((avail) => {
      setBioAvailable(avail);
      const hasSavedEmail =
        localStorage.getItem('memo_last_auth_method') === 'email' &&
        Boolean(localStorage.getItem('memo_last_email')) &&
        Boolean(localStorage.getItem('memo_last_pw'));
      if (avail && (localStorage.getItem('memo_bio_uid') || hasSavedEmail)) {
        handleBiometricLogin();
      }
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await loginWithEmail(email.trim(), password);
      localStorage.setItem('memo_last_auth_method', 'email');
      localStorage.setItem('memo_last_email', email.trim());
      localStorage.setItem('memo_last_pw', password);
      sessionStorage.setItem('memo_pending_unlock', password);
      navigate('/dashboard');
    } catch (err) {
      setError(formatAuthError(err, 'Incorrect email or password.'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      await loginWithGoogle();
      localStorage.setItem('memo_last_auth_method', 'google');
      navigate('/dashboard');
    } catch (err) {
      setError(formatAuthError(err, 'Google sign-in failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleBiometricLogin = async () => {
    setError(null);
    const ok = await authenticateBiometric('Sign in to Memo+');
    if (!ok) return;
    setLoading(true);
    try {
      const method = localStorage.getItem('memo_last_auth_method');
      const savedEmail = localStorage.getItem('memo_last_email');
      const savedPw = localStorage.getItem('memo_last_pw');
      if (method === 'email' && savedEmail && savedPw) {
        await loginWithEmail(savedEmail, savedPw);
        navigate('/dashboard');
      } else {
        setError('Please sign in with Email/Password once to enable 1-tap Fingerprint login, or stay signed in with Google.');
      }
    } catch (err) {
      setError(formatAuthError(err, 'Biometric sign-in failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full bg-cover bg-center bg-no-repeat flex flex-col justify-center px-6 py-10 text-white relative"
      style={{
        backgroundImage: "url('/login-bg.jpg')",
        paddingTop: 'max(3rem, calc(env(safe-area-inset-top) + 1.5rem))',
        paddingBottom: 'max(2.5rem, calc(env(safe-area-inset-bottom) + 1.5rem))',
      }}
    >
      <div className="w-full max-w-sm mx-auto">
        {/* Brand Logo */}
        <div className="flex items-center justify-center gap-1.5 mb-5">
          <img
            src="/memoplus-logo-icon.png"
            alt="Memo+"
            className="h-10 w-auto object-contain drop-shadow-[0_4px_16px_rgba(236,72,153,0.45)]"
          />
          <span className="text-2xl font-extrabold italic tracking-tight">
            Memo<span className="text-fuchsia-400">+</span>
          </span>
        </div>

        <h1 className="text-2xl font-bold text-center tracking-tight">Welcome back</h1>
        <p className="text-xs text-center text-purple-100/75 mt-1.5 mb-6">
          Sign in to access your encrypted Memo+ vault
        </p>

        {!isConfigured && (
          <div className="mb-4 p-3 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-100 text-xs flex gap-2.5 backdrop-blur-md">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Firebase not configured.</strong> Copy <code>.env.example</code> to{' '}
              <code>.env</code> and add your Firebase Web App credentials.
            </div>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-500/20 border border-rose-400/40 text-rose-100 text-xs text-center backdrop-blur-md">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email Address */}
          <div>
            <label className="block text-xs font-semibold text-purple-100/90 mb-1.5 pl-1">
              Email Address
            </label>
            <div className="relative flex items-center">
              <Mail className="w-4 h-4 text-purple-200/80 absolute left-4 z-10 pointer-events-none" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-full bg-white/10 border border-white/25 text-sm text-white placeholder-purple-200/65 backdrop-blur-md focus:outline-none focus:border-fuchsia-400 transition-colors"
                placeholder="you@example.com"
              />
            </div>
          </div>

          {/* Account Password */}
          <div>
            <div className="flex items-center justify-between mb-1.5 px-1">
              <label className="text-xs font-semibold text-purple-100/90">
                Account Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-fuchsia-400 hover:text-fuchsia-300"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-purple-200/80 absolute left-4 z-10 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-11 pr-11 py-3 rounded-full bg-white/10 border border-white/25 text-sm text-white placeholder-purple-200/65 backdrop-blur-md focus:outline-none focus:border-fuchsia-400 transition-colors"
                placeholder="••••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 text-purple-200/80 hover:text-white"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Sign In Button */}
          <button
            type="submit"
            disabled={loading || !isConfigured}
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-rose-500 hover:opacity-95 active:scale-[0.99] text-white font-semibold text-sm shadow-lg shadow-pink-600/35 transition-all flex items-center justify-center gap-2 disabled:opacity-60 mt-2"
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-3 my-5">
          <div className="flex-1 h-px bg-white/20" />
          <span className="text-[11px] font-semibold tracking-wider text-purple-200/70 uppercase">
            Or continue with
          </span>
          <div className="flex-1 h-px bg-white/20" />
        </div>

        {/* Google Sign In */}
        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading || !isConfigured}
          className="w-full py-3 rounded-full bg-white/10 hover:bg-white/15 border border-white/25 backdrop-blur-md text-white font-medium text-sm transition-all flex items-center justify-center gap-2.5 disabled:opacity-60"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>Google</span>
        </button>

        {bioAvailable && (
          <button
            type="button"
            onClick={handleBiometricLogin}
            disabled={loading || !isConfigured}
            className="w-full mt-3 py-3 rounded-full bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 backdrop-blur-md text-white font-medium text-sm transition-all flex items-center justify-center gap-2.5 disabled:opacity-60"
          >
            <Fingerprint className="w-4 h-4 text-indigo-300" />
            <span>Sign in with Fingerprint</span>
          </button>
        )}

        <p className="text-center text-xs text-purple-100/80 mt-6">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="text-fuchsia-400 font-semibold hover:text-fuchsia-300">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
};
