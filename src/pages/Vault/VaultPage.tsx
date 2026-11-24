import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
 ArrowLeft, Copy,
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
import { CardWavePattern } from '@/components/common/CardWavePattern';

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
      {/* Header + Search, Filters & Add Inlined */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="shrink-0">
          <h1 className="text-2xl font-bold">Password Vault</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {filtered.length} encrypted credential(s)
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 xl:max-w-3xl xl:justify-end">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, username, URL, or tag..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-navy-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-3 shrink-0">
            <CustomSelect
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={allCategories.map((c) => ({ value: c, label: c }))}
              className="w-full sm:w-36"
            />
            <CustomSelect
              value={sortBy}
              onChange={(v) => setSortBy(v as 'updated' | 'title')}
              options={[
                { value: 'updated', label: 'Recently' },
                { value: 'title', label: 'Alphabetical' },
              ]}
              className="w-full sm:w-36"
              align="right"
            />
            <button
              onClick={() => {
                setEditingCred(null);
                setIsAddOpen(true);
              }}
              className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shrink-0"
            >
              <Plus className="w-4 h-4" /> Add Credential
            </button>
          </div>
        </div>
      </div>

 {/* Credential List */}
 {filtered.length === 0 ? (
 <div className="p-12 rounded-2xl bg-white dark:bg-navy-900 text-center space-y-3">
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
 <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((cred) => {
            const isRevealed = revealedIds.has(cred.id);
            const isExpired = Boolean(cred.expiresAt && cred.expiresAt < Date.now());
            const hasGradient = Boolean(cred.accentColor);
            const isCustomGradient = Boolean(cred.accentColor?.startsWith('linear-gradient('));
            return (
              <div
                key={cred.id}
                className={`relative overflow-hidden px-5 pt-3.5 pb-4 rounded-2xl transition-all space-y-3 ${
                  hasGradient ? 'bg-white dark:bg-navy-900 text-white' : 'bg-white dark:bg-navy-900'
                }`}
              >
                {hasGradient && (
                  <div
                    aria-hidden="true"
                    style={isCustomGradient ? { background: cred.accentColor } : undefined}
                    className={`absolute inset-0 !mt-0 pointer-events-none dark:opacity-35 ${
                      isCustomGradient ? '' : `bg-gradient-to-br ${cred.accentColor}`
                    }`}
                  />
                )}
                {hasGradient && <CardWavePattern pattern={cred.cardPattern} />}
                <div className="flex items-start justify-between gap-3 relative z-10 !mt-0">
                  <div
                    className="min-w-0 cursor-pointer"
                    onClick={() => setDetailCred(cred)}
                  >
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold truncate">{cred.title}</h3>
                      {isExpired && (
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                            hasGradient
                              ? 'bg-white/20 text-white'
                              : 'bg-rose-500/10 text-rose-500'
                          }`}
                        >
                          Expired
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-xs truncate ${
                        hasGradient ? 'text-white/80' : 'text-slate-500'
                      }`}
                    >
                      {cred.username}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => toggleCredentialFavorite(cred.id)}
                      className={`p-1.5 rounded-lg ${
                        hasGradient
                          ? 'hover:bg-white/15'
                          : 'hover:bg-slate-100 dark:hover:bg-navy-800'
                      }`}
                      title="Toggle Favorite"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          cred.favorite
                            ? 'fill-amber-400 text-amber-400'
                            : hasGradient
                              ? 'text-white/75'
                              : 'text-slate-400'
                        }`}
                      />
                    </button>
                    <button
                      onClick={() => {
                        setEditingCred(cred);
                        setIsAddOpen(true);
                      }}
                      className={`p-1.5 rounded-lg ${
                        hasGradient
                          ? 'text-white/80 hover:text-white hover:bg-white/15'
                          : 'hover:bg-slate-100 dark:hover:bg-navy-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                      }`}
                      title="Edit"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => trashCredential(cred.id)}
                      className={`p-1.5 rounded-lg ${
                        hasGradient
                          ? 'text-white/80 hover:text-white hover:bg-white/15'
                          : 'hover:bg-rose-500/10 text-slate-400 hover:text-rose-500'
                      }`}
                      title="Move to Trash"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Password field */}
                <div
                  className={`relative z-10 flex items-center gap-2 p-2.5 rounded-xl ${
                    hasGradient ? 'bg-black/20' : 'bg-slate-100 dark:bg-navy-850'
                  }`}
                >
                  <span className="flex-1 font-mono text-xs truncate">
                    {isRevealed ? cred.password : '••••••••••••••••'}
                  </span>
                  <button
                    onClick={() => toggleReveal(cred.id)}
                    className={`p-1.5 rounded-lg ${
                      hasGradient
                        ? 'hover:bg-white/15 text-white/85'
                        : 'hover:bg-slate-200/70 dark:hover:bg-navy-800 text-slate-500'
                    }`}
                    title={isRevealed ? 'Hide' : 'Reveal'}
                  >
                    {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  {cred.username && (
                    <button
                      onClick={() => copyToClipboard(cred.username, 'Username copied')}
                      className={`px-2 py-1 rounded-lg text-[11px] font-medium ${
                        hasGradient
                          ? 'bg-white/15 hover:bg-white/25 text-white'
                          : 'bg-slate-200/70 dark:bg-navy-800 hover:bg-slate-300/70'
                      }`}
                    >
                      User
                    </button>
                  )}
                  <button
                    onClick={() => copyToClipboard(cred.password, 'Password copied')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                      hasGradient
                        ? 'bg-white text-slate-900 hover:bg-white/90'
                        : 'bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600/20'
                    }`}
                  >
                    <Copy className="w-3 h-3" /> Pass
                  </button>
                </div>

                <div
                  className={`relative z-10 flex items-center justify-between text-[11px] ${
                    hasGradient ? 'text-white/80' : 'text-slate-500'
                  }`}
                >
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-md ${
                        hasGradient ? 'bg-white/15 text-white' : 'bg-slate-100 dark:bg-navy-800'
                      }`}
                    >
                      {cred.category}
                    </span>
                    {cred.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className={`px-2 py-0.5 rounded-md ${
                          hasGradient
                            ? 'bg-white/15 text-white'
                            : 'bg-indigo-500/10 text-indigo-500'
                        }`}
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
                      className={`inline-flex items-center gap-1 hover:underline ${
                        hasGradient ? 'text-white' : ''
                      }`}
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
 className="fixed inset-0 !mt-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
 onClick={() => setDetailCred(null)}
 >
 <div
 className="w-full max-w-md bg-white dark:bg-navy-900 rounded-none sm:rounded-2xl p-6 space-y-4 h-full max-h-screen sm:h-auto overflow-y-auto"
 onClick={(e) => e.stopPropagation()}
 >
 <div className="flex items-center justify-between">
 <div className="flex items-center gap-2.5">
                <button type="button" onClick={() => setDetailCred(null)} className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-navy-800 text-xs font-semibold shrink-0">
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <h2 className="text-lg font-bold">{detailCred.title}</h2>
              </div>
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
 <div className="p-3 rounded-xl bg-slate-100 dark:bg-navy-850 whitespace-pre-wrap">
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

