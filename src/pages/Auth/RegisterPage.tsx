import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, User, UserPlus } from 'lucide-react';
import { loginWithGoogle, registerWithEmail } from '@/firebase/auth';
import { useAuth } from '@/contexts/AuthContext';
import { evaluatePasswordStrength } from '@/utils/passwordStrength';
import { formatAuthError } from '@/utils/authErrors';

export const RegisterPage: React.FC = () => {
    const navigate = useNavigate();
    const { isConfigured } = useAuth();
    const [displayName, setDisplayName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const strength = evaluatePasswordStrength(password);
    const strengthPercent = Math.min(100, Math.max(15, (strength.score / 4) * 100));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        if (password.length < 8) {
            setError('Account password must be at least 8 characters.');
            return;
        }
        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }
        setLoading(true);
        try {
            await registerWithEmail(email.trim(), password, displayName);
            navigate('/verify-email');
        } catch (err) {
            setError(formatAuthError(err, 'Registration failed. Please try again.'));
        } finally {
            setLoading(false);
        }
    };

    const handleGoogle = async () => {
        setError(null);
        setLoading(true);
        try {
            await loginWithGoogle();
            navigate('/dashboard');
        } catch (err) {
            setError(formatAuthError(err, 'Google sign-in failed. Please try again.'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className="min-h-screen w-full bg-cover bg-center bg-no-repeat flex flex-col justify-center px-6 py-10 text-white relative"
            style={{
                backgroundImage: "linear-gradient(rgba(9, 5, 26, 0.45), rgba(9, 5, 26, 0.55)), url('/auth-bg.jpg')",
                paddingTop: 'max(4.5rem, calc(env(safe-area-inset-top) + 3.5rem))',
                paddingBottom: 'max(2.5rem, calc(env(safe-area-inset-bottom) + 1.5rem))',
            }}
        >
            <div className="w-full max-w-sm mx-auto mt-10">
                <h1 className="text-3xl font-bold text-center tracking-tight">
                    Create Your{' '}
                    <span className="bg-gradient-to-r from-fuchsia-400 to-pink-400 bg-clip-text text-transparent">
                        Account
                    </span>
                </h1>
                <p className="text-xs text-center text-purple-100/80 mt-2 mb-6 leading-relaxed px-2">
                    After verifying your email, you&apos;ll set up your zero-knowledge Master Password.
                </p>

                {error && (
                    <div className="mb-4 p-3 rounded-2xl bg-rose-500/20 border border-rose-400/40 text-rose-100 text-xs text-center backdrop-blur-md">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3.5">
                    {/* Full Name */}
                    <div className="relative flex items-center">
                        <User className="w-4 h-4 text-purple-200/80 absolute left-4 z-10 pointer-events-none" />
                        <input
                            type="text"
                            required
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            className="w-full pl-11 pr-4 py-3 rounded-full bg-white/10 border border-white/25 text-sm text-white placeholder-purple-200/70 backdrop-blur-md focus:outline-none focus:border-fuchsia-400 transition-colors"
                            placeholder="Full Name"
                        />
                    </div>

                    {/* Email Address */}
                    <div className="relative flex items-center">
                        <Mail className="w-4 h-4 text-purple-200/80 absolute left-4 z-10 pointer-events-none" />
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full pl-11 pr-4 py-3 rounded-full bg-white/10 border border-white/25 text-sm text-white placeholder-purple-200/70 backdrop-blur-md focus:outline-none focus:border-fuchsia-400 transition-colors"
                            placeholder="Email Address"
                        />
                    </div>

                    {/* Account Password */}
                    <div className="relative flex items-center">
                        <Lock className="w-4 h-4 text-purple-200/80 absolute left-4 z-10 pointer-events-none" />
                        <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full pl-11 pr-11 py-3 rounded-full bg-white/10 border border-white/25 text-sm text-white placeholder-purple-200/70 backdrop-blur-md focus:outline-none focus:border-fuchsia-400 transition-colors"
                            placeholder="Account Password"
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

                    {/* Password Strength Bar */}
                    <div className="px-1">
                        <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                            <div
                                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-fuchsia-500 transition-all duration-300"
                                style={{ width: password ? `${strengthPercent}%` : '0%' }}
                            />
                        </div>
                    </div>

                    {/* Confirm Password */}
                    <div className="relative flex items-center">
                        <Lock className="w-4 h-4 text-purple-200/80 absolute left-4 z-10 pointer-events-none" />
                        <input
                            type={showConfirmPassword ? 'text' : 'password'}
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full pl-11 pr-11 py-3 rounded-full bg-white/10 border border-white/25 text-sm text-white placeholder-purple-200/70 backdrop-blur-md focus:outline-none focus:border-fuchsia-400 transition-colors"
                            placeholder="Confirm Password"
                        />
                        <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-4 text-purple-200/80 hover:text-white"
                            aria-label="Toggle confirm password visibility"
                        >
                            {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                    </div>

                    {/* Create Account Button */}
                    <button
                        type="submit"
                        disabled={loading || !isConfigured}
                        className="w-full py-3.5 rounded-full bg-gradient-to-r from-fuchsia-500 via-purple-500 to-indigo-500 hover:opacity-95 active:scale-[0.99] text-white font-semibold text-sm shadow-lg shadow-fuchsia-600/35 transition-all flex items-center justify-center gap-2 disabled:opacity-60 mt-2"
                    >
                        <UserPlus className="w-4 h-4" />
                        <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
                    </button>
                </form>

                {/* Divider */}
                <div className="flex items-center gap-3 my-4">
                    <div className="flex-1 h-px bg-white/20" />
                    <span className="text-xs text-purple-200/70">or</span>
                    <div className="flex-1 h-px bg-white/20" />
                </div>

                {/* Google Sign Up */}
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
                    <span>Sign up with Google</span>
                </button>

                <p className="text-center text-xs text-purple-100/80 mt-5">
                    Already have an account?{' '}
                    <Link to="/login" className="text-fuchsia-300 font-semibold hover:text-fuchsia-200">
                        Sign In
                    </Link>
                </p>
            </div>
        </div>
    );
};
