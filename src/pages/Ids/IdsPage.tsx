import React, { useMemo, useState } from 'react';
import {
  ChevronLeft, Copy,
  CreditCard,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useVault } from '@/contexts/VaultContext';
import { ID_TYPES, getIdTypeLabel, type IdCardData, type VaultIdCard } from '@/types';
import { CustomSelect } from '@/components/common/CustomSelect';
import { CardWavePattern } from '@/components/common/CardWavePattern';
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
    toggleIdCardFavorite,
    copyToClipboard,
  } = useVault();

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('All');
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
    <div className="space-y-6 animate-fade-in">
      {/* Header + Search, Filter & Add Inlined */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="shrink-0">
          <h1 className="text-2xl font-bold">Digital ID &amp; Card Wallet</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Store encrypted IDs and cards.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 lg:max-w-2xl lg:justify-end">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ID type, name, or number..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-navy-900 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center shrink-0">
            <CustomSelect
              value={filterType}
              onChange={setFilterType}
              options={['All', ...ID_TYPES].map((t) => ({
                value: t,
                label: t === 'All' ? 'All' : getIdTypeLabel(t),
              }))}
              className="w-full sm:w-48"
              align="right"
            />
            <button
              onClick={() => {
                setEditingCard(null);
                setIsModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shrink-0"
            >
              <Plus className="w-4 h-4" /> Add Digital ID
            </button>
          </div>
        </div>
      </div>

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
                      onClick={() => toggleIdCardFavorite(card.id)}
                      className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
                      title="Favorite"
                    >
                      <Star
                        className={`w-4 h-4 ${card.favorite ? 'fill-amber-300 text-amber-300' : 'text-white/80'
                          }`}
                      />
                    </button>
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
            <div className="px-4 sm:px-6 py-3.5 bg-slate-100/80 dark:bg-navy-850 flex items-center justify-between gap-3">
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

