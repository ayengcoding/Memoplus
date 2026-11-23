import React from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, FileKey2, FileText, KeyRound, Star } from 'lucide-react';
import { useVault } from '@/contexts/VaultContext';
import { stripHtmlToText } from '@/utils/sanitize';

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
        <div className="p-12 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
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
                <KeyRound className="w-4 h-4 text-indigo-500" /> Starred Credentials
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {favCreds.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{c.title}</p>
                      <p className="text-xs text-slate-500 truncate">{c.username}</p>
                    </div>
                    <button
                      onClick={() => copyToClipboard(c.password, 'Password copied')}
                      className="px-3 py-1.5 rounded-xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 text-xs font-semibold"
                    >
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {favIds.map((card) => (
                  <div
                    key={card.id}
                    className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{card.idType}</p>
                      <p className="text-xs text-slate-500 truncate">{card.fullName}</p>
                    </div>
                    <button
                      onClick={() => copyToClipboard(card.idNumber, `${card.idType} number copied`)}
                      className="px-3 py-1.5 rounded-xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 text-xs font-semibold"
                    >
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {favNotes.map((n) => (
                  <Link
                    key={n.id}
                    to="/notes"
                    className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/40"
                  >
                    <p className="text-sm font-bold truncate">{n.title || 'Untitled Note'}</p>
                    <p className="text-xs text-slate-500 truncate mt-1">
                      {stripHtmlToText(n.content) || 'Empty note'}
                    </p>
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {favDocs.map((d) => (
                  <Link
                    key={d.id}
                    to="/documents"
                    className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/40"
                  >
                    <p className="text-sm font-bold truncate">{d.name}</p>
                    <p className="text-xs text-slate-500 mt-1">{d.category}</p>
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
