import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { loginWithGoogle, registerWithEmail } from '@/firebase/auth';
import { useAuth } from '@/contexts/AuthContext';
import { evaluatePasswordStrength } from '@/utils/passwordStrength';

export const RegisterPage: React.FC = () => {
    const navigate = useNavigate();
    const { isConfigured } = useAuth();
    const [displayName, setDisplayName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const strength = evaluatePasswordStrength(password);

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
            setError(err instanceof Error ? err.message : 'Registration failed.');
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
            setError(err instanceof Error ? err.message : 'Google sign-in failed.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-navy-850 p-4">
            <div className="w-full max-w-md bg-white dark:bg-navy-900 rounded-2xl p-6 sm:p-8 animate-slide-up">
                <div className="flex justify-center mb-6">
                    <Link to="/">
                        <BrandLogo size="md" />
                    </Link>
                </div>

                <h1 className="text-xl font-bold text-center text-slate-900 dark:text-white">
                    Create your account
                </h1>
                <p className="text-xs text-center text-slate-500 dark:text-slate-400 mt-1 mb-6">
                    After verifying your email, you&apos;ll set up your zero-knowledge Master Password
                </p>

                {error && (
                    <div className="mb-4 p-3 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                            Full Name
                        </label>
                        <input
                            type="text"
                            required
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                            placeholder="Alex Mercer"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                            Email Address
                        </label>
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                            placeholder="you@example.com"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                            Account Password
                        </label>
                        <div className="relative">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                placeholder="Min 8 characters"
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
                            <div className="mt-2 h-1.5 w-full bg-slate-200 dark:bg-navy-800 rounded-full overflow-hidden">
                                <div
                                    className={`h-full transition-all ${strength.color}`}
                                    style={{ width: `${(strength.score + 1) * 20}%` }}
                                />
                            </div>
                        )}
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                            Confirm Password
                        </label>
                        <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                            placeholder="Re-enter password"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading || !isConfigured}
                        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm transition-all "
                    >
                        <UserPlus className="w-4 h-4" />
                        {loading ? 'Creating account...' : 'Create Account'}
                    </button>
                </form>

                <button
                    type="button"
                    onClick={handleGoogle}
                    disabled={loading || !isConfigured}
                    className="mt-4 w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl bg-slate-100/75 hover:bg-slate-200/80 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-sm font-medium transition-colors disabled:opacity-50"
                >
                    Sign up with Google
                </button>

                <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    Already have an account?{' '}
                    <Link to="/login" className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">
                        Sign in
                    </Link>
                </p>
            </div>
        </div>
    );
};

