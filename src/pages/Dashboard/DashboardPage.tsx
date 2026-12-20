import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  FileKey2,
  FileText,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useVault } from '@/contexts/VaultContext';
import { evaluatePasswordStrength } from '@/utils/passwordStrength';
import { resolveSocialIcon } from '@/utils/socialIcons';
import vaultIcon from '@/assets/vault-icon.png';
import idsIcon from '@/assets/ids-icon.png';
import notesIcon from '@/assets/notes-icon.png';
import documentsIcon from '@/assets/documents-icon.png';
import docCatPdf from '@/assets/doc-cat-pdf.png';
import docCatImage from '@/assets/doc-cat-image.png';
import docCatOther from '@/assets/doc-cat-other.png';
import { stripHtmlToText } from '@/utils/sanitize';
import { CardWavePattern } from '@/components/common/CardWavePattern';

import heroSlide1 from '@/assets/hero-slide-1.png';
import heroSlide1Light from '@/assets/hero-slide-1-light.png';
import heroSlide2 from '@/assets/hero-slide-2.png';
import heroSlide2Light from '@/assets/hero-slide-2-light.png';
import heroSlide3 from '@/assets/hero-slide-3.png';
import heroSlide3Light from '@/assets/hero-slide-3-light.png';

const HeroSlider: React.FC = () => {
  const { theme } = useTheme();
  const slides = [
    { src: theme === 'dark' ? heroSlide1 : heroSlide1Light, alt: 'Your All-in-One Secure Vault' },
    { src: theme === 'dark' ? heroSlide2 : heroSlide2Light, alt: 'Organize & Access Anywhere' },
    { src: theme === 'dark' ? heroSlide3 : heroSlide3Light, alt: 'Secure, Private & Always with You' },
  ];
  const [index, setIndex] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  return (
    <div className="my-2">
      <div
        className="relative -mx-4 sm:mx-0 w-[calc(100%+2rem)] sm:w-full h-48 sm:h-56 rounded-none sm:rounded-2xl overflow-hidden"
        onTouchStart={(e) => {
          touchStartXRef.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchStartXRef.current === null) return;
          const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
          touchStartXRef.current = null;
          if (deltaX < -40) {
            setIndex((i) => (i + 1) % slides.length);
          } else if (deltaX > 40) {
            setIndex((i) => (i - 1 + slides.length) % slides.length);
          }
        }}
      >
        <div
          className="flex h-full transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {slides.map((slide, idx) => (
            <div key={idx} className="relative w-full h-full shrink-0">
              <img
                src={slide.src}
                alt={slide.alt}
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-center gap-1.5 mt-2">
        {slides.map((_, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setIndex(idx)}
            aria-label={`Slide ${idx + 1}`}
            className={`h-1.5 rounded-full transition-all ${
              idx === index
                ? 'w-5 bg-indigo-600 dark:bg-indigo-400'
                : 'w-1.5 bg-slate-300 dark:bg-slate-600'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

export const DashboardPage: React.FC = () => {
  useAuth();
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
  const activeIds = useMemo(
    () => idCards.filter((i) => !i.deletedAt),
    [idCards]
  );

  const recentCounts = useMemo(() => {
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const isNew = (createdAt?: number | string) => {
      if (!createdAt) return false;
      const ts = typeof createdAt === 'number' ? createdAt : new Date(createdAt).getTime();
      return Number.isFinite(ts) && ts >= cutoff;
    };
    return {
      creds: activeCredentials.filter((c) => isNew(c.createdAt)).length,
      ids: activeIds.filter((i) => isNew(i.createdAt)).length,
      notes: activeNotes.filter((n) => isNew(n.createdAt)).length,
      docs: activeDocs.filter((d) => isNew(d.createdAt)).length,
    };
  }, [activeCredentials, activeIds, activeNotes, activeDocs]);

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
      strong: healthy,
      weak,
      reused,
      scorePct: Math.max(0, Math.min(100, scorePct)),
    };
  }, [activeCredentials]);

  const recentNotes = activeNotes.slice(0, 4);

  const formatRelativeDay = (val?: number | string) => {
    if (!val) return '';
    const ts = typeof val === 'number' ? val : new Date(val).getTime();
    if (!Number.isFinite(ts)) return '';
    const now = new Date();
    const d = new Date(ts);
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diffDays = Math.round((todayStart - dayStart) / (24 * 60 * 60 * 1000));
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    return d.toLocaleDateString();
  };

  const recentlyAdded = useMemo(() => {
    const items = [
      ...activeCredentials.map((c) => ({
        id: `cred-${c.id}`,
        title: c.title,
        badge: 'Password',
        badgeClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-300',
        tileClass: 'from-purple-500 to-fuchsia-600 shadow-purple-500/25',
        icon: KeyRound,
        imgSrc: resolveSocialIcon(c.socialIcon, c.title, c.url),
        to: '/vault',
        ts: c.createdAt ?? c.updatedAt ?? 0,
      })),
      ...activeIds.map((i) => ({
        id: `id-${i.id}`,
        title: (i as { cardName?: string; fullName?: string; title?: string }).cardName || (i as { fullName?: string }).fullName || 'Digital ID',
        badge: 'Digital ID',
        badgeClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-300',
        tileClass: 'from-sky-500 to-blue-600 shadow-blue-500/25',
        icon: CreditCard,
        imgSrc: idsIcon,
        to: '/ids',
        ts: i.createdAt ?? i.updatedAt ?? 0,
      })),
      ...activeDocs.map((d) => ({
        id: `doc-${d.id}`,
        title: d.title || 'Secured Document',
        badge: 'Secured Document',
        badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
        tileClass: 'from-emerald-400 to-teal-600 shadow-emerald-500/25',
        icon: FileKey2,
        to: '/documents',
        imgSrc: d.docType === 'pdf' ? docCatPdf : d.docType === 'image' ? docCatImage : docCatOther,
        ts: d.createdAt ?? d.updatedAt ?? 0,
      })),
    ];
    return items
      .sort((a, b) => Number(b.ts) - Number(a.ts))
      .slice(0, 4);
  }, [activeCredentials, activeIds, activeDocs]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Image Slider */}
      <HeroSlider />

      {/* Quick Overview */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Quick Overview</h2>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span>Last sync: Just now</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => navigate('/vault')}
            className="text-left relative overflow-hidden p-3 rounded-2xl bg-white/60 dark:bg-navy-900/50 backdrop-blur-md bg-gradient-to-br from-pink-500/15 via-rose-500/10 to-fuchsia-500/20 dark:from-pink-500/20 dark:via-rose-500/12 dark:to-fuchsia-500/22 cursor-pointer active:scale-[0.98] transition-transform flex items-center gap-2.5"
          >
            <CardWavePattern pattern="waves" compact />
            <span className="relative z-10 w-9 h-9 flex items-center justify-center shrink-0">
              <img src={vaultIcon} alt="Password Vault" className="w-8 h-8 object-contain" />
            </span>
            <div className="relative z-10 min-w-0 flex-1">
              <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 leading-tight">Password Vault</p>
              <div className="flex items-baseline justify-between gap-1 mt-0.5">
                <p className="text-xl font-bold text-slate-900 dark:text-white leading-tight">{activeCredentials.length}</p>
                {recentCounts.creds > 0 && (
                  <span className="text-[10px] font-semibold text-emerald-500 dark:text-emerald-400 whitespace-nowrap">
                    ↗ +{recentCounts.creds} new
                  </span>
                )}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/ids')}
            className="text-left relative overflow-hidden p-3 rounded-2xl bg-white/60 dark:bg-navy-900/50 backdrop-blur-md bg-gradient-to-br from-sky-500/15 via-cyan-500/10 to-teal-500/20 dark:from-sky-500/20 dark:via-cyan-500/12 dark:to-teal-500/22 cursor-pointer active:scale-[0.98] transition-transform flex items-center gap-2.5"
          >
            <CardWavePattern pattern="dots" compact />
            <span className="relative z-10 w-9 h-9 flex items-center justify-center shrink-0">
              <img src={idsIcon} alt="Digital IDs" className="w-8 h-8 object-contain" />
            </span>
            <div className="relative z-10 min-w-0 flex-1">
              <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 leading-tight">Digital IDs</p>
              <div className="flex items-baseline justify-between gap-1 mt-0.5">
                <p className="text-xl font-bold text-slate-900 dark:text-white leading-tight">{activeIds.length}</p>
                {recentCounts.ids > 0 && (
                  <span className="text-[10px] font-semibold text-emerald-500 dark:text-emerald-400 whitespace-nowrap">
                    ↗ +{recentCounts.ids} new
                  </span>
                )}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/notes')}
            className="text-left relative overflow-hidden p-3 rounded-2xl bg-white/60 dark:bg-navy-900/50 backdrop-blur-md bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-yellow-500/20 dark:from-amber-500/20 dark:via-orange-500/12 dark:to-yellow-500/22 cursor-pointer active:scale-[0.98] transition-transform flex items-center gap-2.5"
          >
            <CardWavePattern pattern="rings" compact />
            <span className="relative z-10 w-9 h-9 flex items-center justify-center shrink-0">
              <img src={notesIcon} alt="Private Notes" className="w-8 h-8 object-contain" />
            </span>
            <div className="relative z-10 min-w-0 flex-1">
              <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 leading-tight">Private Notes</p>
              <div className="flex items-baseline justify-between gap-1 mt-0.5">
                <p className="text-xl font-bold text-slate-900 dark:text-white leading-tight">{activeNotes.length}</p>
                {recentCounts.notes > 0 && (
                  <span className="text-[10px] font-semibold text-emerald-500 dark:text-emerald-400 whitespace-nowrap">
                    ↗ +{recentCounts.notes} new
                  </span>
                )}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/documents')}
            className="text-left relative overflow-hidden p-3 rounded-2xl bg-white/60 dark:bg-navy-900/50 backdrop-blur-md bg-gradient-to-br from-indigo-500/15 via-blue-500/10 to-violet-500/20 dark:from-indigo-500/20 dark:via-blue-500/12 dark:to-violet-500/22 cursor-pointer active:scale-[0.98] transition-transform flex items-center gap-2.5"
          >
            <CardWavePattern pattern="bubbles" compact />
            <span className="relative z-10 w-9 h-9 flex items-center justify-center shrink-0">
              <img src={documentsIcon} alt="Secured Docs" className="w-8 h-8 object-contain" />
            </span>
            <div className="relative z-10 min-w-0 flex-1">
              <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 leading-tight">Secured Docs</p>
              <div className="flex items-baseline justify-between gap-1 mt-0.5">
                <p className="text-xl font-bold text-slate-900 dark:text-white leading-tight">{activeDocs.length}</p>
                {recentCounts.docs > 0 ? (
                  <span className="text-[10px] font-semibold text-emerald-500 dark:text-emerald-400 whitespace-nowrap">
                    ↗ +{recentCounts.docs} new
                  </span>
                ) : (
                  <Lock className="w-3.5 h-3.5 text-slate-400/80 shrink-0" />
                )}
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Password Health Overview */}
      <button
        type="button"
        onClick={() => navigate('/security')}
        className="w-full text-left relative overflow-hidden p-4 rounded-2xl bg-white/55 dark:bg-navy-900/45 backdrop-blur-md bg-gradient-to-r from-purple-500/10 via-violet-500/10 to-indigo-500/15 dark:from-purple-900/30 dark:via-violet-900/20 dark:to-indigo-900/30 flex items-center gap-4 cursor-pointer active:scale-[0.99] transition-transform"
      >
        <CardWavePattern pattern="waves" />
        {/* Circular Progress Ring */}
        <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
          <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
            <circle
              cx="32"
              cy="32"
              r="26"
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              className="text-slate-200 dark:text-slate-700/60"
            />
            <circle
              cx="32"
              cy="32"
              r="26"
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 26}
              strokeDashoffset={2 * Math.PI * 26 * (1 - healthStats.scorePct / 100)}
              className={
                healthStats.scorePct >= 80
                  ? 'text-emerald-400'
                  : healthStats.scorePct >= 50
                  ? 'text-amber-400'
                  : 'text-rose-400'
              }
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-sm font-bold text-slate-900 dark:text-white leading-none">
              {healthStats.scorePct}%
            </span>
            <span
              className={`text-[9px] font-semibold mt-0.5 ${
                healthStats.scorePct >= 80
                  ? 'text-emerald-500 dark:text-emerald-400'
                  : healthStats.scorePct >= 50
                  ? 'text-amber-500 dark:text-amber-400'
                  : 'text-rose-500 dark:text-rose-400'
              }`}
            >
              {healthStats.scorePct >= 80 ? 'Strong' : healthStats.scorePct >= 50 ? 'Fair' : 'Weak'}
            </span>
          </div>
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-md bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
            </span>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
              Password Health Score
            </h2>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-300/80 mt-0.5 leading-snug">
            {healthStats.scorePct >= 80
              ? 'Your passwords are overall strong. Keep it up!'
              : 'Some passwords need attention. Tap to review.'}
          </p>
          <div className="flex items-center gap-2.5 mt-2 text-[10px] font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
            <span className="inline-flex items-center gap-1 shrink-0">
              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
              {healthStats.strong} Strong
            </span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <AlertTriangle className="w-3 h-3 text-amber-500" />
              {healthStats.weak} Weak
            </span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <RefreshCw className="w-3 h-3 text-slate-400" />
              {healthStats.reused} Reused
            </span>
          </div>
        </div>

        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
      </button>

      {/* Recently Added & Recently Edited Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-0 sm:p-5 rounded-2xl bg-transparent sm:bg-white dark:bg-transparent sm:dark:bg-navy-900">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Recently Added</h2>
            <Link
              to="/vault"
              className="inline-flex items-center gap-0.5 text-xs font-medium text-pink-500 hover:underline"
            >
              View All <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {recentlyAdded.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No items saved yet. Add a password, digital ID, or document to get started.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentlyAdded.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.id}
                    onClick={() => navigate(item.to)}
                    className="p-3 rounded-2xl bg-white/85 dark:bg-navy-900/75 backdrop-blur-md hover:bg-white dark:hover:bg-navy-850 cursor-pointer flex items-center gap-3 transition-colors"
                  >
                    {item.imgSrc ? (
                      <img
                        src={item.imgSrc}
                        alt={item.title}
                        className="w-10 h-10 rounded-xl object-cover bg-white/90 p-0.5 shadow-sm shrink-0"
                      />
                    ) : (
                      <div
                        className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.tileClass} shadow-md flex items-center justify-center text-white shrink-0`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 border-l border-slate-200/70 dark:border-slate-700/50 pl-3">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {item.title}
                      </p>
                      <span
                        className={`inline-block mt-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full ${item.badgeClass}`}
                      >
                        {item.badge}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-400 shrink-0">
                      <span>{formatRelativeDay(item.ts)}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-0 sm:p-5 rounded-2xl bg-transparent sm:bg-white dark:bg-transparent sm:dark:bg-navy-900">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Recently Edited Notes</h2>
            <Link
              to="/notes"
              className="inline-flex items-center gap-0.5 text-xs font-medium text-pink-500 hover:underline"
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
              {recentNotes.map((n, idx) => (
                <div
                  key={n.id}
                  onClick={() => navigate('/notes')}
                  className="p-3 rounded-2xl bg-white/85 dark:bg-navy-900/75 backdrop-blur-md hover:bg-white dark:hover:bg-navy-850 cursor-pointer flex items-center gap-3 transition-colors"
                >
                  <div
                    className={`w-10 h-10 rounded-xl bg-gradient-to-br ${
                      idx % 2 === 0
                        ? 'from-amber-400 to-orange-500 shadow-amber-500/25'
                        : 'from-pink-400 to-rose-500 shadow-pink-500/25'
                    } shadow-md flex items-center justify-center text-white shrink-0`}
                  >
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1 border-l border-slate-200/70 dark:border-slate-700/50 pl-3">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {n.title || 'Untitled Note'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                      {stripHtmlToText(n.content) || 'Empty note'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-slate-400 shrink-0">
                    <span>{formatRelativeDay(n.updatedAt)}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

