import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Copy, CreditCard, FileKey2, FileText, KeyRound, Star } from 'lucide-react';
import { useVault } from '@/contexts/VaultContext';
import { stripHtmlToText } from '@/utils/sanitize';
import { CardWavePattern } from '@/components/common/CardWavePattern';

export const FavoritesPage: React.FC = () => {
  const { credentials, notes, documents, idCards, copyToClipboard } = useVault();

  const favCreds = credentials.filter((c) => !c.deletedAt && c.favorite);
  const favNotes = notes.filter((n) => !n.deletedAt && n.favorite);
  const favDocs = documents.filter((d) => !d.deletedAt && d.favorite);
  const favIds = idCards.filter((i) => !i.deletedAt && i.favorite);

  const total = favCreds.length + favNotes.length + favDocs.length + favIds.length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Favorites</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Quick access to your starred credentials, digital IDs, notes, and documents
        </p>
      </div>

      {total === 0 ? (
        <div className="p-12 rounded-2xl bg-white dark:bg-navy-900 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
            <Star className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold">No favorites yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Star any credential, digital ID, private note, or document to pin it here for instant
            access.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {favCreds.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-pink-500" /> Starred Credentials
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {favCreds.map((c) => (
                  <div
                    key={c.id}
                    className="relative overflow-hidden p-5 min-h-[96px] rounded-2xl bg-white/60 dark:bg-navy-900/45 backdrop-blur-md bg-gradient-to-br from-pink-500/15 via-rose-500/10 to-fuchsia-500/20 dark:from-pink-500/20 dark:via-rose-500/12 dark:to-fuchsia-500/22 flex items-center justify-between gap-3"
                  >
                    <CardWavePattern pattern="waves" />
                    <div className="relative z-10 flex items-center gap-3 min-w-0">
                      <div className="p-2.5 rounded-xl bg-pink-500/15 text-pink-600 dark:text-pink-400 shrink-0">
                        <KeyRound className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{c.title}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 truncate">{c.username}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => copyToClipboard(c.password, 'Password copied')}
                      className="relative z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shrink-0 transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy Pass
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {favIds.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-500" /> Starred Digital IDs
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {favIds.map((card) => (
                  <div
                    key={card.id}
                    className="relative overflow-hidden p-5 min-h-[96px] rounded-2xl bg-white/60 dark:bg-navy-900/45 backdrop-blur-md bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-cyan-500/20 dark:from-emerald-500/20 dark:via-teal-500/12 dark:to-cyan-500/22 flex items-center justify-between gap-3"
                  >
                    <CardWavePattern pattern="bubbles" />
                    <div className="relative z-10 flex items-center gap-3 min-w-0">
                      <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                        <CreditCard className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{card.idType}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 truncate">{card.fullName}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => copyToClipboard(card.idNumber, `${card.idType} number copied`)}
                      className="relative z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shrink-0 transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy ID
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {favNotes.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <FileText className="w-4 h-4 text-violet-500" /> Starred Notes
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {favNotes.map((n) => (
                  <Link
                    key={n.id}
                    to="/notes"
                    className="relative overflow-hidden p-5 min-h-[96px] rounded-2xl bg-white/60 dark:bg-navy-900/45 backdrop-blur-md bg-gradient-to-br from-violet-500/15 via-purple-500/10 to-indigo-500/20 dark:from-violet-500/20 dark:via-purple-500/12 dark:to-indigo-500/22 flex items-center justify-between gap-3 transition-transform hover:-translate-y-0.5"
                  >
                    <CardWavePattern pattern="dots" />
                    <div className="relative z-10 flex items-center gap-3 min-w-0">
                      <div className="p-2.5 rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-400 shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{n.title || 'Untitled Note'}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">
                          {stripHtmlToText(n.content) || 'Empty note'}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="relative z-10 w-4 h-4 text-slate-400 shrink-0" />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {favDocs.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <FileKey2 className="w-4 h-4 text-cyan-500" /> Starred Documents
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {favDocs.map((d) => (
                  <Link
                    key={d.id}
                    to="/documents"
                    className="relative overflow-hidden p-5 min-h-[96px] rounded-2xl bg-white/60 dark:bg-navy-900/45 backdrop-blur-md bg-gradient-to-br from-cyan-500/15 via-teal-500/10 to-sky-500/20 dark:from-cyan-500/20 dark:via-teal-500/12 dark:to-sky-500/22 flex items-center justify-between gap-3 transition-transform hover:-translate-y-0.5"
                  >
                    <CardWavePattern pattern="rings" />
                    <div className="relative z-10 flex items-center gap-3 min-w-0">
                      <div className="p-2.5 rounded-xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 shrink-0">
                        <FileKey2 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{d.title || d.name}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">{d.category}</p>
                      </div>
                    </div>
                    <ArrowUpRight className="relative z-10 w-4 h-4 text-slate-400 shrink-0" />
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
