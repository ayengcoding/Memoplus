import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CreditCard,
  FileKey2,
  FileText,
  KeyRound,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Wand2,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useVault } from '@/contexts/VaultContext';
import { evaluatePasswordStrength } from '@/utils/passwordStrength';
import { stripHtmlToText } from '@/utils/sanitize';

export const DashboardPage: React.FC = () => {
  const { profile } = useAuth();
  const { credentials, notes, documents } = useVault();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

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
      activeCredentials.filter((c) => c.favorite).length +
      activeNotes.filter((n) => n.favorite).length +
      activeDocs.filter((d) => d.favorite).length,
    [activeCredentials, activeNotes, activeDocs]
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

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return null;
    return {
      creds: activeCredentials
        .filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.username.toLowerCase().includes(q) ||
            c.url.toLowerCase().includes(q)
        )
        .slice(0, 5),
      notes: activeNotes
        .filter(
          (n) =>
            n.title.toLowerCase().includes(q) ||
            stripHtmlToText(n.content).toLowerCase().includes(q)
        )
        .slice(0, 5),
    };
  }, [search, activeCredentials, activeNotes]);

  const recentCreds = activeCredentials.slice(0, 4);
  const recentNotes = activeNotes.slice(0, 4);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Welcome back, {profile?.displayName ?? 'Vault Owner'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Your vault is decrypted locally in memory with AES-256-GCM.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search passwords & notes..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
          />
          {searchResults && (
            <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl p-2 z-30 max-h-80 overflow-y-auto">
              {searchResults.creds.length === 0 && searchResults.notes.length === 0 ? (
                <p className="text-xs text-slate-500 p-3 text-center">No matches found</p>
              ) : (
                <>
                  {searchResults.creds.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => navigate('/vault')}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-semibold">{c.title}</p>
                        <p className="text-[11px] text-slate-500">{c.username}</p>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-500">
                        Vault
                      </span>
                    </button>
                  ))}
                  {searchResults.notes.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => navigate('/notes')}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800 flex items-center justify-between"
                    >
                      <p className="text-xs font-semibold truncate">{n.title || 'Untitled Note'}</p>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-violet-500/10 text-violet-500">
                        Note
                      </span>
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-3">
        <Link
          to="/vault?new=1"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-500/20 transition-all"
        >
          <Plus className="w-4 h-4" /> Add Credential
        </Link>
        <Link
          to="/notes?new=1"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 text-xs font-semibold transition-all"
        >
          <FileText className="w-4 h-4 text-violet-500" /> New Private Note
        </Link>
        <Link
          to="/ids"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 text-xs font-semibold transition-all"
        >
          <CreditCard className="w-4 h-4 text-emerald-500" /> Digital IDs
        </Link>
        <Link
          to="/generator"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 text-xs font-semibold transition-all"
        >
          <Wand2 className="w-4 h-4 text-cyan-500" /> Generate Password
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Saved Passwords
            </span>
            <KeyRound className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold">{activeCredentials.length}</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Private Notes
            </span>
            <FileText className="w-4 h-4 text-violet-500" />
          </div>
          <p className="text-2xl font-bold">{activeNotes.length}</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Secure Documents
            </span>
            <FileKey2 className="w-4 h-4 text-cyan-500" />
          </div>
          <p className="text-2xl font-bold">{activeDocs.length}</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Favorites</span>
            <Star className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold">{favoritesCount}</p>
        </div>
      </div>

      {/* Password Health Overview */}
      <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
              healthStats.scorePct >= 80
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
        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold">Recent Credentials</h2>
            <Link to="/vault" className="text-xs text-indigo-500 hover:underline">
              View all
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
                  className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950/60 hover:bg-slate-100 dark:hover:bg-navy-800/70 cursor-pointer flex items-center justify-between transition-colors"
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

        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold">Recently Edited Notes</h2>
            <Link to="/notes" className="text-xs text-indigo-500 hover:underline">
              View all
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
                  className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950/60 hover:bg-slate-100 dark:hover:bg-navy-800/70 cursor-pointer transition-colors"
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

