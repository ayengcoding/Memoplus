import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  FileKey2,
  FileText,
  KeyRound,
  Lock,
  Moon,
  Shield,
  Smartphone,
  Sun,
  WifiOff,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';

export const LandingPage: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();

  const features = [
    {
      icon: Lock,
      title: 'Zero-Knowledge AES-256-GCM',
      desc: 'All passwords, notes, and files are encrypted locally in your browser before touching Cloud Firestore.',
    },
    {
      icon: KeyRound,
      title: 'PBKDF2 600k Key Derivation',
      desc: 'Your Master Password derives a Key Encryption Key locally—never transmitted or stored on servers.',
    },
    {
      icon: FileText,
      title: 'Private Digital Notepad',
      desc: 'Rich-text encrypted notes with auto-save, pinning, tags, categories, and recoverable trash.',
    },
    {
      icon: FileKey2,
      title: 'Encrypted Document Vault',
      desc: 'Upload PDFs, DOCX, TXT, and images encrypted client-side with unique 96-bit initialization vectors.',
    },
    {
      icon: WifiOff,
      title: 'Offline-First Encrypted Cache',
      desc: 'Access your vault offline via encrypted IndexedDB and automatically sync changes when reconnected.',
    },
    {
      icon: Smartphone,
      title: 'Installable Native-Feel PWA',
      desc: 'Install Memo+ on Windows, macOS, iOS, or Android with a responsive mobile-first interface.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-slate-100 overflow-x-hidden">
      {/* Header */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-white/80 dark:bg-navy-950/80 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <BrandLogo size="md" />
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-navy-900 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold whitespace-nowrap transition-all shadow-lg shadow-indigo-500/20"
              >
                Open Vault <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-2.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-900 whitespace-nowrap transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold whitespace-nowrap transition-all shadow-lg shadow-indigo-500/20"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-16 sm:pb-20 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-[11px] sm:text-xs font-semibold mb-6 max-w-full">
          <Shield className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate sm:whitespace-normal">
            Client-Side AES-256-GCM • Zero-Knowledge
          </span>
        </div>
        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white max-w-3xl mx-auto leading-[1.12]">
          Your Digital Life,{' '}
          <span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400 bg-clip-text text-transparent">
            Encrypted at the Source.
          </span>
        </h1>
        <p className="mt-5 text-sm sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Memo+ combines an enterprise-grade password manager, a private rich-text notepad, and
          encrypted document storage into a single installable Progressive Web App.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 max-w-md sm:max-w-none mx-auto">
          <Link
            to={user ? '/dashboard' : '/register'}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-xl shadow-indigo-500/25 transition-all"
          >
            {user ? 'Go to Dashboard' : 'Create Your Encrypted Vault'}
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-navy-900 font-semibold text-sm transition-all"
          >
            Sign In to Existing Vault
          </Link>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> Web Crypto API
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> Firebase Auth &amp; Rules
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> Offline Encrypted IndexedDB
          </span>
        </div>
      </section>

      {/* Features Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {features.map((f) => (
            <div
              key={f.title}
              className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800/90 shadow-sm hover:border-indigo-500/40 transition-all"
            >
              <div className="w-11 h-11 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
                <f.icon className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">{f.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-8 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
        Memo+ — Zero-Knowledge Password Manager &amp; Private Digital Notepad PWA
      </footer>
    </div>
  );
};
