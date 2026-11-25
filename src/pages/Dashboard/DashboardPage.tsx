import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  CreditCard,
  FileKey2,
  FileText,
  KeyRound,
  Plus,
  ShieldCheck,
  Star,
  Wand2,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useVault } from '@/contexts/VaultContext';
import { evaluatePasswordStrength } from '@/utils/passwordStrength';
import { stripHtmlToText } from '@/utils/sanitize';
import { CardWavePattern } from '@/components/common/CardWavePattern';

export const DashboardPage: React.FC = () => {
  const { profile } = useAuth();
  const { credentials, notes, documents, idCards } = useVault();
  const navigate = useNavigate();

  const activeCredentials = useMemo(
    () => credentials.filter((c) => !c.deletedAt),
    [credentials]
  );
  const activeNotes = useMemo(
    () => notes.filter((n) => !n.deletedAt && !n.archived),
    [notes]
  );
  const activeDocs = useMemo(
    () => documents.filter((d) => !d.deletedAt),
    [documents]
  );

  const favoritesCount = useMemo(
    () =>
      credentials.filter((c) => !c.deletedAt && c.favorite).length +
      notes.filter((n) => !n.deletedAt && n.favorite).length +
      documents.filter((d) => !d.deletedAt && d.favorite).length +
      idCards.filter((i) => !i.deletedAt && i.favorite).length,
    [credentials, notes, documents, idCards]
  );

  const healthStats = useMemo(() => {
    let weak = 0;
    const passwordCounts = new Map<string, number>();

    for (const c of activeCredentials) {
      const res = evaluatePasswordStrength(c.password);
      if (res.score <= 1) weak++;
      if (c.password) {
        passwordCounts.set(c.password, (passwordCounts.get(c.password) ?? 0) + 1);
      }
    }

    let reused = 0;
    for (const count of passwordCounts.values()) {
      if (count > 1) reused += count;
    }

    const total = activeCredentials.length;
    const healthy = Math.max(0, total - weak);
    const scorePct = total === 0 ? 100 : Math.round(((healthy - reused * 0.5) / total) * 100);
    return {
      weak,
      reused,
      scorePct: Math.max(0, Math.min(100, scorePct)),
    };
  }, [activeCredentials]);

  const recentCreds = activeCredentials.slice(0, 4);
  const recentNotes = activeNotes.slice(0, 4);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome + Quick Actions Inlined on Desktop */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white leading-tight">
            <span>Hi there 👋</span>
            <span className="block text-indigo-600 dark:text-indigo-400 mt-0.5">
              {profile?.displayName ?? 'Vault Owner'}
            </span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Everything is organized and right where you left it.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2.5 xl:justify-end">
          <Link
            to="/vault?new=1"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all"
          >
            <Plus className="w-4 h-4" /> Add Credential
          </Link>
          <Link
            to="/notes"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-navy-900 text-xs font-semibold transition-all"
          >
            <FileText className="w-4 h-4 text-violet-500" /> New Private Note
          </Link>
          <Link
            to="/ids"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-navy-900 text-xs font-semibold transition-all"
          >
            <CreditCard className="w-4 h-4 text-emerald-500" /> Digital IDs
          </Link>
          <Link
            to="/generator"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-navy-900 text-xs font-semibold transition-all"
          >
            <Wand2 className="w-4 h-4 text-cyan-500" /> Generate Password
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative overflow-hidden p-5 rounded-2xl bg-white/60 dark:bg-navy-900/45 backdrop-blur-md bg-gradient-to-br from-pink-500/15 via-rose-500/10 to-fuchsia-500/20 dark:from-pink-500/20 dark:via-rose-500/12 dark:to-fuchsia-500/22">
          <CardWavePattern pattern="waves" />
          <div className="relative z-10 flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Saved Passwords</span>
            <span className="p-1.5 rounded-lg bg-pink-500/15 text-pink-600 dark:text-pink-400">
              <KeyRound className="w-4 h-4" />
            </span>
          </div>
          <p className="relative z-10 text-2xl font-bold text-slate-900 dark:text-white">{activeCredentials.length}</p>
        </div>

        <div className="relative overflow-hidden p-5 rounded-2xl bg-white/60 dark:bg-navy-900/45 backdrop-blur-md bg-gradient-to-br from-violet-500/15 via-purple-500/10 to-indigo-500/20 dark:from-violet-500/20 dark:via-purple-500/12 dark:to-indigo-500/22">
          <CardWavePattern pattern="dots" />
          <div className="relative z-10 flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Private Notes</span>
            <span className="p-1.5 rounded-lg bg-violet-500/15 text-violet-600 dark:text-violet-400">
              <FileText className="w-4 h-4" />
            </span>
          </div>
          <p className="relative z-10 text-2xl font-bold text-slate-900 dark:text-white">{activeNotes.length}</p>
        </div>

        <div className="relative overflow-hidden p-5 rounded-2xl bg-white/60 dark:bg-navy-900/45 backdrop-blur-md bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-cyan-500/20 dark:from-emerald-500/20 dark:via-teal-500/12 dark:to-cyan-500/22">
          <CardWavePattern pattern="rings" />
          <div className="relative z-10 flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Secure Documents</span>
            <span className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <FileKey2 className="w-4 h-4" />
            </span>
          </div>
          <p className="relative z-10 text-2xl font-bold text-slate-900 dark:text-white">{activeDocs.length}</p>
        </div>

        <div className="relative overflow-hidden p-5 rounded-2xl bg-white/60 dark:bg-navy-900/45 backdrop-blur-md bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-rose-500/20 dark:from-amber-500/20 dark:via-orange-500/12 dark:to-rose-500/22">
          <CardWavePattern pattern="bubbles" />
          <div className="relative z-10 flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Favorites</span>
            <span className="p-1.5 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Star className="w-4 h-4" />
            </span>
          </div>
          <p className="relative z-10 text-2xl font-bold text-slate-900 dark:text-white">{favoritesCount}</p>
        </div>
      </div>

      {/* Password Health Overview */}
      <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center ${healthStats.scorePct >= 80
                ? 'bg-emerald-500/10 text-emerald-500'
                : 'bg-amber-500/10 text-amber-500'
              }`}
          >
            {healthStats.scorePct >= 80 ? (
              <ShieldCheck className="w-6 h-6" />
            ) : (
              <AlertTriangle className="w-6 h-6" />
            )}
          </div>
          <div>
            <h2 className="text-sm font-bold">
              Password Health Score: {healthStats.scorePct}%
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {healthStats.weak} weak password(s) • {healthStats.reused} reused password(s)
            </p>
          </div>
        </div>
        <Link
          to="/security"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          Open Security Center <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Recent Credentials & Recent Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-0 sm:p-5 rounded-2xl bg-transparent sm:bg-white dark:bg-transparent sm:dark:bg-navy-900">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold">Recent Credentials</h2>
            <Link
              to="/vault"
              className="inline-flex items-center gap-0.5 text-xs font-medium text-indigo-500 hover:underline"
            >
              View All <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {recentCreds.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No credentials saved yet. Add your first password to get started.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentCreds.map((c) => (
                <div
                  key={c.id}
                  onClick={() => navigate('/vault')}
                  className="p-3 rounded-xl bg-white sm:bg-slate-100 dark:bg-navy-900 sm:dark:bg-navy-850 hover:bg-slate-50 sm:hover:bg-slate-100 dark:hover:bg-navy-800/70 cursor-pointer flex items-center justify-between transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{c.title}</p>
                    <p className="text-xs text-slate-500 truncate">{c.username || c.url}</p>
                  </div>
                  <span className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-200/70 dark:bg-navy-800 text-slate-600 dark:text-slate-300">
                    {c.category}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-0 sm:p-5 rounded-2xl bg-transparent sm:bg-white dark:bg-transparent sm:dark:bg-navy-900">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold">Recently Edited Notes</h2>
            <Link
              to="/notes"
              className="inline-flex items-center gap-0.5 text-xs font-medium text-indigo-500 hover:underline"
            >
              View All <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {recentNotes.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No private notes yet. Create an encrypted note for recovery codes or Wi-Fi keys.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentNotes.map((n) => (
                <div
                  key={n.id}
                  onClick={() => navigate('/notes')}
                  className="p-3 rounded-xl bg-white sm:bg-slate-100 dark:bg-navy-900 sm:dark:bg-navy-850 hover:bg-slate-50 sm:hover:bg-slate-100 dark:hover:bg-navy-800/70 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold truncate">{n.title || 'Untitled Note'}</p>
                    <span className="text-[10px] text-slate-400">
                      {new Date(n.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {stripHtmlToText(n.content) || 'Empty note'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

