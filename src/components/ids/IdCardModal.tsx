import React, { useState } from 'react';
import { Eye, EyeOff, ImagePlus, X } from 'lucide-react';
import { ID_TYPES, isPaymentCardType, type IdCardData, type VaultIdCard } from '@/types';
import { CustomSelect } from '@/components/common/CustomSelect';

interface IdCardModalProps {
  initial?: VaultIdCard | null;
  onClose: () => void;
  onSave: (data: IdCardData, existingId?: string) => Promise<void>;
}

const CARD_COLORS = [
  { label: 'Indigo', value: 'from-indigo-600 via-indigo-700 to-violet-800' },
  { label: 'Emerald', value: 'from-emerald-600 via-teal-700 to-cyan-800' },
  { label: 'Blue', value: 'from-blue-600 via-sky-700 to-indigo-800' },
  { label: 'Slate', value: 'from-slate-700 via-slate-800 to-navy-900' },
  { label: 'Amber', value: 'from-amber-600 via-orange-700 to-rose-800' },
];

const COLOR_PALETTE = [
  '#4f46e5',
  '#7c3aed',
  '#2563eb',
  '#0891b2',
  '#059669',
  '#d97706',
  '#e11d48',
  '#db2777',
  '#0f172a',
  '#334155',
];

function parseCustomGradient(val?: string): string[] {
  if (!val || !val.startsWith('linear-gradient(')) {
    return ['#4f46e5', '#06b6d4', '#7c3aed'];
  }
  const matches = val.match(/#[0-9a-fA-F]{6}/g);
  if (matches && matches.length >= 2) return matches.slice(0, 3);
  return ['#4f46e5', '#06b6d4', '#7c3aed'];
}

async function compressImageToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 900;
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unsupported'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => reject(new Error('Invalid image'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export const IdCardModal: React.FC<IdCardModalProps> = ({ initial, onClose, onSave }) => {
  const [idType, setIdType] = useState(initial?.idType ?? ID_TYPES[0]);
  const [idNumber, setIdNumber] = useState(initial?.idNumber ?? '');
  const [fullName, setFullName] = useState(initial?.fullName ?? '');
  const [issuingAgency, setIssuingAgency] = useState(initial?.issuingAgency ?? '');
  const [issueDate, setIssueDate] = useState(initial?.issueDate ?? '');
  const [expiryDate, setExpiryDate] = useState(initial?.expiryDate ?? '');
  const [cvv, setCvv] = useState(initial?.cvv ?? '');
  const [pin, setPin] = useState(initial?.pin ?? '');
  const [showSecrets, setShowSecrets] = useState(false);
  const [notes, setNotes] = useState(initial?.notes ?? '');

  const isCard = isPaymentCardType(idType);
  const [accentColor, setAccentColor] = useState(
    initial?.accentColor ?? CARD_COLORS[0].value
  );
  const [isCustomGradient, setIsCustomGradient] = useState(
    Boolean(initial?.accentColor?.startsWith('linear-gradient('))
  );
  const parsedStops = parseCustomGradient(initial?.accentColor);
  const [stopCount, setStopCount] = useState<2 | 3>(parsedStops.length === 3 ? 3 : 2);
  const [customStops, setCustomStops] = useState<[string, string, string]>([
    parsedStops[0] ?? '#4f46e5',
    parsedStops[1] ?? '#06b6d4',
    parsedStops[2] ?? '#7c3aed',
  ]);
  const [frontImageBase64, setFrontImageBase64] = useState(initial?.frontImageBase64 ?? '');
  const [backImageBase64, setBackImageBase64] = useState(initial?.backImageBase64 ?? '');
  const [saving, setSaving] = useState(false);

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    side: 'front' | 'back'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageToBase64(file);
    if (side === 'front') setFrontImageBase64(dataUrl);
    else setBackImageBase64(dataUrl);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(
        {
          idType,
          idNumber: idNumber.trim(),
          fullName: fullName.trim(),
          issuingAgency: issuingAgency.trim(),
          issueDate,
          expiryDate,
          ...(isCard ? { cvv: cvv.trim(), pin: pin.trim() } : {}),
          notes,
          accentColor,
          frontImageBase64: frontImageBase64 || undefined,
          backImageBase64: backImageBase64 || undefined,
        },
        initial?.id
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-slide-up max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-bold">
            {initial ? 'Edit Digital ID' : 'Add Digital ID'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                ID Type *
              </label>
              <CustomSelect
                value={idType}
                onChange={setIdType}
                options={ID_TYPES.map((t) => ({ value: t, label: t }))}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {isCard ? 'Card Number *' : 'ID Number *'}
              </label>
              <input
                type="text"
                required
                value={idNumber}
                onChange={(e) => setIdNumber(e.target.value)}
                placeholder={isCard ? 'e.g. 4532 1234 5678 9010' : 'e.g. 34-1234567-8'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 font-mono text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {isCard ? 'Cardholder Name *' : 'Full Name on ID *'}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Juan Dela Cruz"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {isCard ? 'Bank / Issuer' : 'Issuing Agency'}
              </label>
              <input
                type="text"
                value={issuingAgency}
                onChange={(e) => setIssuingAgency(e.target.value)}
                placeholder={isCard ? 'e.g. BDO, BPI, UnionBank' : 'e.g. PSA, SSS, PRC, LTO'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {isCard && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    CVV / CVC
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowSecrets((s) => !s)}
                    className="text-[11px] text-indigo-500 hover:underline inline-flex items-center gap-1"
                  >
                    {showSecrets ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    {showSecrets ? 'Hide' : 'Show'}
                  </button>
                </div>
                <input
                  type={showSecrets ? 'text' : 'password'}
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value)}
                  placeholder="123"
                  maxLength={6}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 font-mono text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  ATM PIN (Optional)
                </label>
                <input
                  type={showSecrets ? 'text' : 'password'}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="••••••"
                  maxLength={12}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 font-mono text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {isCard ? 'Valid From (Optional)' : 'Issue Date'}
              </label>
              <input
                type={isCard ? 'text' : 'date'}
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                placeholder={isCard ? 'MM/YY' : undefined}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Expiry Date
              </label>
              <input
                type={isCard ? 'text' : 'date'}
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                placeholder={isCard ? 'MM/YY' : undefined}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Card Gradient Theme */}
          <div className="space-y-3">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Card Theme
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              {CARD_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => {
                    setIsCustomGradient(false);
                    setAccentColor(c.value);
                  }}
                  className={`h-8 w-12 rounded-lg bg-gradient-to-br ${c.value} transition-transform ${
                    !isCustomGradient && accentColor === c.value
                      ? 'scale-105 ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-navy-900'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                  title={c.label}
                />
              ))}
              <button
                type="button"
                onClick={() => {
                  setIsCustomGradient(true);
                  const activeStops = customStops.slice(0, stopCount);
                  setAccentColor(`linear-gradient(135deg, ${activeStops.join(', ')})`);
                }}
                style={{
                  background: `linear-gradient(135deg, ${customStops
                    .slice(0, stopCount)
                    .join(', ')})`,
                }}
                className={`h-8 px-3 rounded-lg text-[11px] font-bold text-white shadow-sm transition-transform ${
                  isCustomGradient
                    ? 'scale-105 ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-navy-900'
                    : 'opacity-80 hover:opacity-100'
                }`}
              >
                Custom
              </button>
            </div>

            {isCustomGradient && (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Custom Gradient
                  </span>
                  <div className="inline-flex rounded-lg bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 p-0.5">
                    {([2, 3] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => {
                          setStopCount(cnt);
                          const nextStops = customStops.slice(0, cnt);
                          setAccentColor(`linear-gradient(135deg, ${nextStops.join(', ')})`);
                        }}
                        className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold transition-colors ${
                          stopCount === cnt
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        {cnt} Colors
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Gradient Preview */}
                <div
                  className="h-7 w-full rounded-lg shadow-inner"
                  style={{
                    background: `linear-gradient(135deg, ${customStops
                      .slice(0, stopCount)
                      .join(', ')})`,
                  }}
                />

                {/* Color Stops */}
                <div className="space-y-2.5">
                  {Array.from({ length: stopCount }).map((_, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-slate-500">
                          Color {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={customStops[idx]}
                          onChange={(e) => {
                            const val = e.target.value;
                            const next: [string, string, string] = [...customStops] as [
                              string,
                              string,
                              string,
                            ];
                            next[idx] = val;
                            setCustomStops(next);
                            if (/^#[0-9a-fA-F]{6}$/.test(val)) {
                              setAccentColor(
                                `linear-gradient(135deg, ${next.slice(0, stopCount).join(', ')})`
                              );
                            }
                          }}
                          className="w-24 px-2 py-1 rounded-lg bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700 font-mono text-[11px] outline-none"
                          placeholder="#4f46e5"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {COLOR_PALETTE.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => {
                              const next: [string, string, string] = [...customStops] as [
                                string,
                                string,
                                string,
                              ];
                              next[idx] = hex;
                              setCustomStops(next);
                              setAccentColor(
                                `linear-gradient(135deg, ${next.slice(0, stopCount).join(', ')})`
                              );
                            }}
                            style={{ backgroundColor: hex }}
                            className={`w-6 h-6 rounded-full transition-transform ${
                              customStops[idx].toLowerCase() === hex
                                ? 'scale-110 ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-navy-950'
                                : 'opacity-80 hover:opacity-100'
                            }`}
                            title={hex}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Front & Back ID Images */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 cursor-pointer text-center">
                <ImagePlus className="w-4 h-4 text-indigo-500" />
                <span className="text-[11px] font-medium">
                  {frontImageBase64 ? 'Change Front Photo ✓' : 'Attach Front Photo'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, 'front')}
                  className="hidden"
                />
              </label>
              {frontImageBase64 && (
                <button
                  type="button"
                  onClick={() => setFrontImageBase64('')}
                  className="w-full text-[11px] text-rose-500 hover:underline"
                >
                  Remove Front Photo
                </button>
              )}
            </div>
            <div className="space-y-1">
              <label className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 cursor-pointer text-center">
                <ImagePlus className="w-4 h-4 text-indigo-500" />
                <span className="text-[11px] font-medium">
                  {backImageBase64 ? 'Change Back Photo ✓' : 'Attach Back Photo'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, 'back')}
                  className="hidden"
                />
              </label>
              {backImageBase64 && (
                <button
                  type="button"
                  onClick={() => setBackImageBase64('')}
                  className="w-full text-[11px] text-rose-500 hover:underline"
                >
                  Remove Back Photo
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="RDO code, branch, or remarks..."
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium hover:bg-slate-50 dark:hover:bg-navy-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-lg shadow-indigo-500/20"
            >
              {saving ? 'Encrypting...' : initial ? 'Save Changes' : 'Save ID Card'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

