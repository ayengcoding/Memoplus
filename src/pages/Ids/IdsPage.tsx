import React, { useMemo, useState } from 'react';
import {
  ChevronLeft, Copy,
  CreditCard,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Printer,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { useVault } from '@/contexts/VaultContext';
import { getIdTypeLabel, type IdCardData, type VaultIdCard } from '@/types';
import { CardWavePattern } from '@/components/common/CardWavePattern';
import idsHeaderBg from '@/assets/ids-header-bg.png';
import idsHeaderBgLight from '@/assets/ids-header-bg-light.png';
import plusFabIcon from '@/assets/plus-fab.png';
import plusFabLightIcon from '@/assets/plus-fab-light.png';
import { IdCardModal } from '@/components/ids/IdCardModal';
import {
  downloadIdAsPdf,
  printIdCard,
  type IdLayoutMode,
  type IdPrintSize,
} from '@/utils/idPdfGenerator';

export const IdsPage: React.FC = () => {
  const {
    idCards,
    addIdCard,
    updateIdCard,
    trashIdCard,
    copyToClipboard,
  } = useVault();

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('All');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<VaultIdCard | null>(null);
  const [viewingCard, setViewingCard] = useState<VaultIdCard | null>(null);
  const [fullscreenImage, setFullscreenImage] = useState<{ src: string; label: string } | null>(null);
  const [revealViewerSecrets, setRevealViewerSecrets] = useState(false);
  const [layoutMode, setLayoutMode] = useState<IdLayoutMode>('horizontal');
  const [printSize, setPrintSize] = useState<IdPrintSize>('actual');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return idCards
      .filter((c) => !c.deletedAt)
      .filter((c) => filterType === 'All' || c.idType === filterType)
      .filter(
        (c) =>
          !q ||
          c.idType.toLowerCase().includes(q) ||
          getIdTypeLabel(c.idType).toLowerCase().includes(q) ||
          c.fullName.toLowerCase().includes(q) ||
          c.idNumber.toLowerCase().includes(q) ||
          (c.issuingAgency ?? '').toLowerCase().includes(q)
      );
  }, [idCards, search, filterType]);

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const maskIdNumber = (num: string) => {
    if (num.length <= 4) return '••••';
    return `${'•'.repeat(Math.max(4, num.length - 4))}${num.slice(-4)}`;
  };

  const handleSave = async (data: IdCardData, existingId?: string) => {
    if (existingId && editingCard) {
      await updateIdCard({ ...editingCard, ...data });
    } else {
      await addIdCard(data);
    }
  };

  return (
    <div className="space-y-6 pb-24 animate-fade-in">
      {/* Header Banner */}
      <div
        className="relative overflow-hidden -mx-4 sm:-mx-6 lg:-mx-8 rounded-none sm:rounded-2xl min-h-[155px] sm:min-h-[175px] p-4 pb-12 sm:p-6 sm:pb-14 flex flex-col justify-center bg-cover bg-center bg-[image:var(--ids-bg-light)] dark:bg-[image:var(--ids-bg-dark)]"
        style={{
          '--ids-bg-light': `url(${idsHeaderBgLight})`,
          '--ids-bg-dark': `url(${idsHeaderBg})`,
        } as React.CSSProperties}
      >
        <div className="relative z-10 max-w-[65%]">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Digital{' '}
            <span className="bg-gradient-to-r from-purple-600 to-fuchsia-500 bg-clip-text text-transparent">
              Cards &amp; IDs
            </span>
          </h1>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
            Store encrypted IDs and cards.
          </p>
        </div>
      </div>

      {/* Search Bar + Filter Dropdown (one line) */}
      <div className="flex items-center gap-2 relative z-20">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 z-10 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ID type, name, or number..."
            className="w-full pl-11 pr-4 py-3 rounded-full bg-white/85 dark:bg-white/10 backdrop-blur-md text-sm outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setIsFilterOpen((prev) => !prev)}
            aria-label="Filter IDs"
            className={`inline-flex items-center gap-1.5 px-3.5 py-3 rounded-full text-xs font-semibold transition-all ${
              filterType !== 'All'
                ? 'bg-gradient-to-r from-purple-600 to-fuchsia-500 text-white shadow-md shadow-purple-500/25'
                : 'bg-white/85 dark:bg-white/10 backdrop-blur-md text-slate-600 dark:text-slate-100 hover:bg-white dark:hover:bg-white/15'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span className="max-w-[80px] truncate">
              {filterType === 'All' ? 'Filter' : getIdTypeLabel(filterType)}
            </span>
          </button>

          {isFilterOpen && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setIsFilterOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-48 max-h-64 overflow-y-auto rounded-2xl bg-white dark:bg-navy-900 shadow-xl border border-slate-200/70 dark:border-white/10 py-1.5 z-30">
                {['All', ...Array.from(new Set(idCards.filter((c) => !c.deletedAt).map((c) => c.idType)))].map(
                  (t) => {
                    const active = filterType === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          setFilterType(t);
                          setIsFilterOpen(false);
                        }}
                        className={`w-full text-left px-3.5 py-2 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-purple-50 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5'
                        }`}
                      >
                        {t === 'All' ? 'All IDs & Cards' : getIdTypeLabel(t)}
                      </button>
                    );
                  }
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Floating Add Digital ID Button */}
      <button
        type="button"
        onClick={() => {
          setEditingCard(null);
          setIsModalOpen(true);
        }}
        aria-label="Add Digital ID"
        className="fixed right-5 bottom-28 lg:bottom-8 z-30 w-11 h-11 bg-transparent flex items-center justify-center active:scale-95 transition-transform"
      >
        <img src={plusFabLightIcon} alt="Add" className="w-11 h-11 object-contain block dark:hidden" />
        <img src={plusFabIcon} alt="Add" className="w-11 h-11 object-contain hidden dark:block" />
      </button>

      {/* ID Cards Grid */}
      {filtered.length === 0 ? (
        <div className="p-12 rounded-2xl bg-white dark:bg-navy-900 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
            <CreditCard className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold">No Digital IDs saved yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Add your National ID, SSS, PhilHealth, PRC, Driver&apos;s License, or Passport. All
            details and card photos are encrypted locally with AES-256-GCM.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-5">
          {filtered.map((card) => {
            const isRevealed = revealedIds.has(card.id);
            const isCustom = Boolean(card.accentColor?.startsWith('linear-gradient('));
            const gradient = card.accentColor || 'from-indigo-600 via-indigo-700 to-violet-800';
            return (
              <div
                key={card.id}
                onClick={() => setViewingCard(card)}
                className="relative overflow-hidden rounded-2xl bg-white dark:bg-navy-900 text-white p-3.5 sm:p-5 cursor-pointer transition-transform hover:-translate-y-0.5 flex flex-col justify-between min-h-[144px] sm:min-h-[196px]"
              >
                {/* Translucent Gradient Layer (more transparent in dark mode) */}
                <div
                  aria-hidden="true"
                  style={isCustom ? { background: card.accentColor } : undefined}
                  className={`absolute inset-0 pointer-events-none dark:opacity-35 ${
                    isCustom ? '' : `bg-gradient-to-br ${gradient}`
                  }`}
                />
                {/* Decorative Card Pattern */}
                <CardWavePattern pattern={card.cardPattern} />

                <div className="flex items-start justify-between gap-2 relative z-10">
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-wider">
                      <ShieldCheck className="w-3 h-3" />
                      {card.issuingAgency || 'Verified ID'}
                    </span>
                    <h3 className="text-sm sm:text-base font-bold mt-1 sm:mt-1.5 leading-snug">{getIdTypeLabel(card.idType)}</h3>
                  </div>

                  <div
                    className="flex items-center gap-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => {
                        setEditingCard(card);
                        setIsModalOpen(true);
                      }}
                      className="p-1.5 rounded-lg hover:bg-white/15 transition-colors text-white/85"
                      title="Edit"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => trashIdCard(card.id)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/30 transition-colors text-white/85"
                      title="Move to Trash"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* ID Number Row */}
                <div
                  className="my-2 sm:my-4 flex items-center justify-between gap-2 bg-black/20 backdrop-blur-sm rounded-xl px-3 py-1.5 sm:px-3.5 sm:py-2.5 relative z-10"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="font-mono text-xs sm:text-sm tracking-wider truncate">
                    {isRevealed ? card.idNumber : maskIdNumber(card.idNumber)}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => toggleReveal(card.id)}
                      className="p-1.5 rounded-lg hover:bg-white/15 text-white/85"
                      title={isRevealed ? 'Hide ID Number' : 'Reveal ID Number'}
                    >
                      {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => copyToClipboard(card.idNumber, `${card.idType} number copied`)}
                      className="p-1.5 rounded-lg hover:bg-white/15 text-white/85"
                      title="Copy ID Number"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-end justify-between text-[11px] sm:text-xs relative z-10">
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-wider text-white/70">Holder</p>
                    <p className="font-semibold truncate">{card.fullName}</p>
                  </div>
                  {card.expiryDate && (
                    <div className="text-right shrink-0 ml-3">
                      <p className="text-[10px] uppercase tracking-wider text-white/70">Expires</p>
                      <p className="font-medium">{card.expiryDate}</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isModalOpen && (
        <IdCardModal
          initial={editingCard}
          onClose={() => {
            setIsModalOpen(false);
            setEditingCard(null);
          }}
          onSave={handleSave}
        />
      )}

      {fullscreenImage && (
        <div
          onClick={() => setFullscreenImage(null)}
          className="fixed inset-0 !mt-0 z-[60] flex flex-col items-center justify-center bg-black/85 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl flex flex-col items-center gap-3"
          >
            <div className="w-full flex items-center justify-between text-white">
              <p className="text-sm font-semibold">{fullscreenImage.label}</p>
              <button
                type="button"
                onClick={() => setFullscreenImage(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label="Close full image"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={fullscreenImage.src}
              alt={fullscreenImage.label}
              className="max-w-full max-h-[85vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}

      {/* Detailed eGov-style Card Viewer */}
      {viewingCard && (
        <div
          className="fixed inset-0 !mt-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setViewingCard(null)}
        >
          <div
            className="w-full max-w-4xl bg-white dark:bg-navy-900 rounded-none sm:rounded-2xl overflow-hidden h-full max-h-screen sm:h-auto sm:max-h-[90vh] flex flex-col animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-6 py-3.5 pt-14 sm:pt-3.5 bg-slate-100/80 dark:bg-navy-850 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setViewingCard(null)}
                className="sm:hidden p-2 rounded-xl bg-white dark:bg-navy-900 text-slate-700 dark:text-slate-200 shrink-0"
                aria-label="Back"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="hidden sm:block w-8 shrink-0" />

              <h2 className="flex-1 text-center text-base sm:text-lg font-bold">
                {getIdTypeLabel(viewingCard.idType)}
              </h2>

              <div className="sm:hidden w-9 shrink-0" />
              <button
                type="button"
                onClick={() => setViewingCard(null)}
                className="hidden sm:inline-flex p-2 rounded-xl bg-white/80 dark:bg-navy-900/80 hover:bg-white dark:hover:bg-navy-800 shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Layout, Print Size & Actions Bar */}
            <div className="px-3 sm:px-6 py-2 sm:py-3 bg-slate-100 dark:bg-navy-850 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 sm:gap-3">
              <div className="flex items-center justify-between sm:justify-start gap-2 sm:gap-4">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className="hidden sm:inline text-xs font-medium text-slate-500">Layout:</span>
                  <div className="inline-flex rounded-xl bg-white dark:bg-navy-900 p-0.5">
                    <button
                      type="button"
                      onClick={() => setLayoutMode('vertical')}
                      className={`px-2 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors ${layoutMode === 'vertical'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                      Vertical
                    </button>
                    <button
                      type="button"
                      onClick={() => setLayoutMode('horizontal')}
                      className={`px-2 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors ${layoutMode === 'horizontal'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                      Horizontal
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className="hidden sm:inline text-xs font-medium text-slate-500">Print Size:</span>
                  <div className="inline-flex rounded-xl bg-white dark:bg-navy-900 p-0.5">
                    {[
                      { id: 'actual', label: 'Actual ID' },
                      { id: 'enlarged', label: '1.5×' },
                      { id: 'full', label: 'Full' },
                    ].map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setPrintSize(s.id as IdPrintSize)}
                        className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors ${printSize === s.id
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => downloadIdAsPdf(viewingCard, layoutMode, printSize)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] sm:text-xs font-semibold transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => printIdCard(viewingCard, layoutMode, printSize)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-xl bg-white dark:bg-navy-900 hover:bg-slate-200/70 dark:hover:bg-navy-800 text-slate-700 dark:text-slate-200 text-[11px] sm:text-xs font-semibold transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm">
                <div>
                  <span className="text-slate-500 text-[11px] uppercase tracking-wider block">
                    Full Name
                  </span>
                  <span className="font-semibold mt-0.5 block">{viewingCard.fullName}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[11px] uppercase tracking-wider block">
                    ID Number
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono font-bold">{viewingCard.idNumber}</span>
                    <button
                      onClick={() =>
                        copyToClipboard(viewingCard.idNumber, `${viewingCard.idType} number copied`)
                      }
                      className="p-1 rounded-lg bg-indigo-600/10 text-indigo-600 dark:text-indigo-400"
                      title="Copy ID Number"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 text-[11px] uppercase tracking-wider block">
                    Issue Date
                  </span>
                  <span className="text-xs font-medium mt-1 block">
                    {viewingCard.issueDate || 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 text-[11px] uppercase tracking-wider block">
                    Expiry Date
                  </span>
                  <span className="text-xs font-medium mt-1 block">
                    {viewingCard.expiryDate || 'N/A'}
                  </span>
                </div>
                {(viewingCard.cvv || viewingCard.pin) && (
                  <>
                    {viewingCard.cvv && (
                      <div>
                        <span className="text-slate-500 text-[11px] uppercase tracking-wider block">
                          CVV / CVC
                        </span>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="font-mono font-bold">
                            {revealViewerSecrets ? viewingCard.cvv : '•••'}
                          </span>
                          <button
                            onClick={() => setRevealViewerSecrets((s) => !s)}
                            className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-navy-800 text-slate-500"
                          >
                            {revealViewerSecrets ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            onClick={() => copyToClipboard(viewingCard.cvv!, 'CVV copied')}
                            className="p-1 rounded-lg bg-indigo-600/10 text-indigo-600 dark:text-indigo-400"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                    {viewingCard.pin && (
                      <div>
                        <span className="text-slate-500 text-[11px] uppercase tracking-wider block">
                          ATM PIN
                        </span>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="font-mono font-bold">
                            {revealViewerSecrets ? viewingCard.pin : '••••'}
                          </span>
                          <button
                            onClick={() => copyToClipboard(viewingCard.pin!, 'PIN copied')}
                            className="p-1 rounded-lg bg-indigo-600/10 text-indigo-600 dark:text-indigo-400"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {(viewingCard.frontImageBase64 || viewingCard.backImageBase64) && (
                <div
                  className={`grid gap-4 ${layoutMode === 'horizontal' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                    }`}
                >
                  {viewingCard.frontImageBase64 && (
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-navy-850 ">
                      <p className="text-xs font-semibold text-slate-500 mb-2">Front Side</p>
                      <img
                        src={viewingCard.frontImageBase64}
                        alt="ID Front"
                        title="Click to view full size"
                        onClick={() =>
                          setFullscreenImage({
                            src: viewingCard.frontImageBase64!,
                            label: `${getIdTypeLabel(viewingCard.idType)} — Front Side`,
                          })
                        }
                        className="w-full rounded-lg object-contain max-h-64 cursor-zoom-in hover:opacity-95 transition-opacity"
                      />
                    </div>
                  )}
                  {viewingCard.backImageBase64 && (
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-navy-850 ">
                      <p className="text-xs font-semibold text-slate-500 mb-2">Back Side</p>
                      <img
                        src={viewingCard.backImageBase64}
                        alt="ID Back"
                        title="Click to view full size"
                        onClick={() =>
                          setFullscreenImage({
                            src: viewingCard.backImageBase64!,
                            label: `${getIdTypeLabel(viewingCard.idType)} — Back Side`,
                          })
                        }
                        className="w-full rounded-lg object-contain max-h-64 cursor-zoom-in hover:opacity-95 transition-opacity"
                      />
                    </div>
                  )}
                </div>
              )}

              {viewingCard.notes && (
                <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-xs whitespace-pre-wrap">
                  {viewingCard.notes}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

