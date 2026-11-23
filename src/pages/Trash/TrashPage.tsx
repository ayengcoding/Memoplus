import React from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { useVault } from '@/contexts/VaultContext';

export const TrashPage: React.FC = () => {
  const {
    credentials,
    notes,
    documents,
    idCards,
    restoreCredential,
    deleteCredentialForever,
    restoreNote,
    deleteNoteForever,
    restoreDocument,
    deleteDocumentForever,
    restoreIdCard,
    deleteIdCardForever,
  } = useVault();

  const trashedCreds = credentials.filter((c) => Boolean(c.deletedAt));
  const trashedNotes = notes.filter((n) => Boolean(n.deletedAt));
  const trashedDocs = documents.filter((d) => Boolean(d.deletedAt));
  const trashedIds = idCards.filter((i) => Boolean(i.deletedAt));
  const total =
    trashedCreds.length + trashedNotes.length + trashedDocs.length + trashedIds.length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Trash</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Restore deleted items or permanently erase them from your vault
        </p>
      </div>

      {total === 0 ? (
        <div className="p-12 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-navy-800 text-slate-400 flex items-center justify-center">
            <Trash2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold">Trash is empty</h3>
          <p className="text-xs text-slate-500">
            Items you delete from Password Vault, Digital IDs, Private Notes, or Documents appear
            here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {trashedCreds.map((c) => (
            <div
              key={c.id}
              className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <span className="text-[10px] uppercase font-semibold text-indigo-500">
                  Credential
                </span>
                <p className="text-sm font-bold">{c.title}</p>
                <p className="text-xs text-slate-500">{c.username}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => restoreCredential(c.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Restore
                </button>
                <button
                  onClick={() => deleteCredentialForever(c.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Forever
                </button>
              </div>
            </div>
          ))}

          {trashedIds.map((card) => (
            <div
              key={card.id}
              className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <span className="text-[10px] uppercase font-semibold text-emerald-500">
                  Digital ID
                </span>
                <p className="text-sm font-bold">{card.idType}</p>
                <p className="text-xs text-slate-500">{card.fullName}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => restoreIdCard(card.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Restore
                </button>
                <button
                  onClick={() => deleteIdCardForever(card.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Forever
                </button>
              </div>
            </div>
          ))}

          {trashedNotes.map((n) => (
            <div
              key={n.id}
              className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <span className="text-[10px] uppercase font-semibold text-violet-500">Note</span>
                <p className="text-sm font-bold">{n.title || 'Untitled Note'}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => restoreNote(n.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Restore
                </button>
                <button
                  onClick={() => deleteNoteForever(n.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Forever
                </button>
              </div>
            </div>
          ))}

          {trashedDocs.map((d) => (
            <div
              key={d.id}
              className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <span className="text-[10px] uppercase font-semibold text-cyan-500">Document</span>
                <p className="text-sm font-bold">{d.name}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => restoreDocument(d.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Restore
                </button>
                <button
                  onClick={() => deleteDocumentForever(d.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Forever
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
