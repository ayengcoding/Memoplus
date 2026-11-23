import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useVault } from '@/contexts/VaultContext';
import { DEFAULT_CATEGORIES, type CredentialData, type VaultCredential } from '@/types';
import { CredentialModal } from '@/components/vault/CredentialModal';
import { CustomSelect } from '@/components/common/CustomSelect';

export const VaultPage: React.FC = () => {
  const {
    credentials,
    categories,
    addCredential,
    updateCredential,
    trashCredential,
    toggleCredentialFavorite,
    copyToClipboard,
  } = useVault();

  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'updated' | 'title'>('updated');
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [editingCred, setEditingCred] = useState<VaultCredential | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [detailCred, setDetailCred] = useState<VaultCredential | null>(null);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingCred(null);
      setIsAddOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const allCategories = [
    'All',
    ...DEFAULT_CATEGORIES,
    ...categories.map((c) => c.name).filter((n) => !DEFAULT_CATEGORIES.includes(n as never)),
  ];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return credentials
      .filter((c) => !c.deletedAt)
      .filter((c) => selectedCategory === 'All' || c.category === selectedCategory)
      .filter(
        (c) =>
          !q ||
          c.title.toLowerCase().includes(q) ||
          c.username.toLowerCase().includes(q) ||
          c.url.toLowerCase().includes(q) ||
          c.tags.some((t) => t.toLowerCase().includes(q))
      )
      .sort((a, b) =>
        sortBy === 'title' ? a.title.localeCompare(b.title) : b.updatedAt - a.updatedAt
      );
  }, [credentials, search, selectedCategory, sortBy]);

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSave = async (data: CredentialData, existingId?: string) => {
    if (existingId && editingCred) {
      await updateCredential({ ...editingCred, ...data });
    } else {
      await addCredential(data);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Password Vault</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {filtered.length} encrypted credential(s)
          </p>
        </div>
        <button
          onClick={() => {
            setEditingCred(null);
            setIsAddOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-lg shadow-indigo-500/20"
        >
          <Plus className="w-4 h-4" /> Add Credential
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, username, URL, or tag..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="grid grid-cols-2 sm:flex gap-3">
          <CustomSelect
            value={selectedCategory}
            onChange={setSelectedCategory}
            options={allCategories.map((c) => ({ value: c, label: c }))}
            className="w-full sm:w-44"
          />
          <CustomSelect
            value={sortBy}
            onChange={(v) => setSortBy(v as 'updated' | 'title')}
            options={[
              { value: 'updated', label: 'Sort: Recently Updated' },
              { value: 'title', label: 'Sort: Title (A-Z)' },
            ]}
            className="w-full sm:w-52"
            align="right"
          />
        </div>
      </div>

      {/* Credential List */}
      {filtered.length === 0 ? (
        <div className="p-12 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
            <KeyRound className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold">No credentials found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Add your first website login, Wi-Fi password, or API key. Everything is encrypted with
            AES-256-GCM before leaving your device.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((cred) => {
            const isRevealed = revealedIds.has(cred.id);
            const isExpired = Boolean(cred.expiresAt && cred.expiresAt < Date.now());
            return (
              <div
                key={cred.id}
                className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/40 transition-all space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className="min-w-0 cursor-pointer"
                    onClick={() => setDetailCred(cred)}
                  >
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold truncate">{cred.title}</h3>
                      {isExpired && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-500 font-semibold">
                          Expired
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate">{cred.username}</p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => toggleCredentialFavorite(cred.id)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800"
                      title="Toggle Favorite"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          cred.favorite ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                        }`}
                      />
                    </button>
                    <button
                      onClick={() => {
                        setEditingCred(cred);
                        setIsAddOpen(true);
                      }}
                      className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      title="Edit"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => trashCredential(cred.id)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-500"
                      title="Move to Trash"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Password field */}
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200/70 dark:border-slate-800">
                  <span className="flex-1 font-mono text-xs truncate">
                    {isRevealed ? cred.password : '••••••••••••••••'}
                  </span>
                  <button
                    onClick={() => toggleReveal(cred.id)}
                    className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-navy-800 text-slate-500"
                    title={isRevealed ? 'Hide' : 'Reveal'}
                  >
                    {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => copyToClipboard(cred.username, 'Username copied')}
                    className="px-2 py-1 rounded-lg bg-slate-200/70 dark:bg-navy-800 hover:bg-slate-300/70 text-[11px] font-medium"
                  >
                    User
                  </button>
                  <button
                    onClick={() => copyToClipboard(cred.password, 'Password copied')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600/20 text-[11px] font-semibold"
                  >
                    <Copy className="w-3 h-3" /> Pass
                  </button>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-navy-800">
                      {cred.category}
                    </span>
                    {cred.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-500"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  {cred.url && (
                    <a
                      href={cred.url.startsWith('http') ? cred.url : `https://${cred.url}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:text-indigo-500"
                    >
                      Open <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isAddOpen && (
        <CredentialModal
          initial={editingCred}
          onClose={() => {
            setIsAddOpen(false);
            setEditingCred(null);
          }}
          onSave={handleSave}
        />
      )}

      {detailCred && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setDetailCred(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{detailCred.title}</h2>
              <span className="text-xs px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-500">
                {detailCred.category}
              </span>
            </div>
            <div className="space-y-2 text-xs">
              <p>
                <span className="text-slate-500">Username:</span> {detailCred.username}
              </p>
              {detailCred.url && (
                <p>
                  <span className="text-slate-500">URL:</span> {detailCred.url}
                </p>
              )}
              {detailCred.notes && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 whitespace-pre-wrap">
                  {detailCred.notes}
                </div>
              )}
              <p className="text-[11px] text-slate-400 pt-2">
                Created {new Date(detailCred.createdAt).toLocaleString()} • Updated{' '}
                {new Date(detailCred.updatedAt).toLocaleString()}
              </p>
            </div>
            <button
              onClick={() => setDetailCred(null)}
              className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-navy-800 text-sm font-medium"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

