import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
 ArrowLeft, Copy,
 Edit3,
 ExternalLink,
 Eye,
 EyeOff,
 KeyRound,
 Search,
 ShieldCheck,
 SlidersHorizontal,
 Trash2,
} from 'lucide-react';
import vaultHeaderBgLight from '@/assets/vault-header-bg-light.png';
import vaultHeaderBgDark from '@/assets/vault-header-bg-dark.png';
import { resolveSocialIcon } from '@/utils/socialIcons';
import { useVault } from '@/contexts/VaultContext';
import plusFabIcon from '@/assets/plus-fab.png';
import plusFabLightIcon from '@/assets/plus-fab-light.png';
import { useTheme } from '@/contexts/ThemeContext';
import { type CredentialData, type VaultCredential } from '@/types';
import { CredentialModal } from '@/components/vault/CredentialModal';
import { CardWavePattern } from '@/components/common/CardWavePattern';

export const VaultPage: React.FC = () => {
 const { theme } = useTheme();
 const {
 credentials,
 addCredential,
 updateCredential,
 trashCredential,
 copyToClipboard,
 } = useVault();

 const [searchParams, setSearchParams] = useSearchParams();
 const [search, setSearch] = useState('');
 const [selectedCategory, setSelectedCategory] = useState<string>('All');
 const [sortBy, setSortBy] = useState<'updated' | 'title'>('updated');
 const [showSortMenu, setShowSortMenu] = useState(false);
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

  const allCategories = useMemo(() => {
    const used = new Set(
      credentials.filter((c) => !c.deletedAt).map((c) => c.category).filter(Boolean)
    );
    return ['All', ...Array.from(used)];
  }, [credentials]);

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
 <div className="space-y-6 pb-24 animate-fade-in">
      {/* Header Banner */}
      <div
        className="relative overflow-hidden -mx-4 sm:-mx-6 lg:-mx-8 rounded-none sm:rounded-2xl min-h-[155px] sm:min-h-[175px] p-4 pb-12 sm:p-6 sm:pb-14 flex flex-col justify-center bg-cover bg-center"
        style={{ backgroundImage: `url(${theme === 'dark' ? vaultHeaderBgDark : vaultHeaderBgLight})` }}
      >
        <div className="relative z-10 max-w-[65%]">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Password{' '}
            <span className="bg-gradient-to-r from-purple-600 to-fuchsia-500 bg-clip-text text-transparent">
              Vault
            </span>
          </h1>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
            {filtered.length} encrypted credential(s)
          </p>
        </div>
      </div>

      {/* Search Bar + Filter Button */}
      <div className="flex items-center gap-2.5 relative">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 z-10 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, username, URL, or tag..."
            className="w-full pl-11 pr-4 py-3 rounded-full bg-white/85 dark:bg-white/10 backdrop-blur-md text-sm outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setShowSortMenu((v) => !v)}
            aria-label="Sort credentials"
            className="w-11 h-11 rounded-full bg-white/85 dark:bg-white/10 backdrop-blur-md flex items-center justify-center text-purple-600 dark:text-purple-300 shadow-sm hover:bg-white dark:hover:bg-white/15"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
          {showSortMenu && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setShowSortMenu(false)}
              />
              <div className="absolute right-0 mt-2 w-48 max-h-72 overflow-y-auto rounded-2xl bg-white dark:bg-navy-900 shadow-xl border border-slate-200/70 dark:border-slate-700/50 p-1.5 z-30">
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Category
                </div>
                {allCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setShowSortMenu(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                      selectedCategory === cat
                        ? 'bg-purple-500/15 text-purple-600 dark:text-purple-300'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-850'
                    }`}
                  >
                    {cat === 'All' ? 'All Categories' : cat}
                  </button>
                ))}
                <div className="my-1 border-t border-slate-200/70 dark:border-slate-700/50" />
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Sort by
                </div>
                {[
                  { value: 'updated' as const, label: 'Recently Added' },
                  { value: 'title' as const, label: 'Alphabetical' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setSortBy(opt.value);
                      setShowSortMenu(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                      sortBy === opt.value
                        ? 'bg-purple-500/15 text-purple-600 dark:text-purple-300'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-850'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Floating Add Credential Button */}
      <button
        type="button"
        onClick={() => {
          setEditingCred(null);
          setIsAddOpen(true);
        }}
        aria-label="Add Credential"
        className="fixed right-5 bottom-28 lg:bottom-8 z-30 w-11 h-11 bg-transparent flex items-center justify-center active:scale-95 transition-transform"
      >
        <img src={plusFabLightIcon} alt="Add" className="w-11 h-11 object-contain block dark:hidden" />
        <img src={plusFabIcon} alt="Add" className="w-11 h-11 object-contain hidden dark:block" />
      </button>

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
            const hasGradient = false;
            const CARD_VARIANTS = [
              {
                pattern: 'waves' as const,
                grad: 'from-sky-400/25 via-purple-400/20 to-pink-400/25 dark:from-sky-500/35 dark:via-purple-500/30 dark:to-pink-500/35',
              },
              {
                pattern: 'dots' as const,
                grad: 'from-violet-400/25 via-fuchsia-400/20 to-rose-400/25 dark:from-violet-500/35 dark:via-fuchsia-500/30 dark:to-rose-500/35',
              },
              {
                pattern: 'rings' as const,
                grad: 'from-emerald-400/25 via-teal-400/20 to-cyan-400/25 dark:from-emerald-500/35 dark:via-teal-500/30 dark:to-cyan-500/35',
              },
              {
                pattern: 'bubbles' as const,
                grad: 'from-amber-400/25 via-orange-400/20 to-pink-400/25 dark:from-amber-500/35 dark:via-orange-500/30 dark:to-pink-500/35',
              },
              {
                pattern: 'rings' as const,
                grad: 'from-indigo-400/25 via-blue-400/20 to-cyan-400/25 dark:from-indigo-500/35 dark:via-blue-500/30 dark:to-cyan-500/35',
              },
            ];
            let hash = 0;
            for (let i = 0; i < cred.id.length; i++) {
              hash = (hash * 31 + cred.id.charCodeAt(i)) >>> 0;
            }
            const variant = CARD_VARIANTS[hash % CARD_VARIANTS.length];
            return (
              <div
                key={cred.id}
                className={`relative overflow-hidden px-5 pt-3.5 pb-4 rounded-2xl transition-all space-y-3 bg-white/70 dark:bg-navy-900/60 backdrop-blur-md bg-gradient-to-br ${variant.grad}`}
              >
                <CardWavePattern pattern={variant.pattern} />
                <div className="flex items-start justify-between gap-3 relative z-10 !mt-0">
                  <div
                    className="min-w-0 flex items-center gap-3 cursor-pointer"
                    onClick={() => setDetailCred(cred)}
                  >
                    {(() => {
                      const socialImg = resolveSocialIcon(cred.socialIcon, cred.title, cred.url);
                      return socialImg ? (
                        <img
                          src={socialImg}
                          alt={cred.title}
                          className="w-10 h-10 rounded-xl object-cover shrink-0 shadow-sm bg-white/90 dark:bg-white/90 p-0.5"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/20 to-indigo-500/20 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0">
                          <KeyRound className="w-5 h-5" />
                        </div>
                      );
                    })()}
                    <div className="min-w-0">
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
                  </div>

                  <div className="flex items-center gap-1">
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

