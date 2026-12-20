import React, { useState } from 'react';
import { ChevronLeft, Eye, EyeOff, ImagePlus, Pipette, Shuffle, Sparkles, X } from 'lucide-react';
import { ID_TYPES, getIdTypeLabel, isPaymentCardType, CARD_PATTERNS, type CardPatternStyle, type IdCardData, type VaultIdCard } from '@/types';
import { CustomSelect } from '@/components/common/CustomSelect';
import { DatePickerModal } from '@/components/common/DatePickerModal';
import { CardWavePattern } from '@/components/common/CardWavePattern';
import { runLocalIdOcr } from '@/utils/idOcrParser';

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
        const keepAlpha =
          file.type === 'image/png' ||
          file.type === 'image/webp' ||
          file.type === 'image/svg+xml' ||
          /\.png$/i.test(file.name);
        const encode = (maxWidth: number, quality: number): string => {
          const scale = Math.min(1, maxWidth / img.width);
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas unsupported');
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          if (keepAlpha) {
            const webp = canvas.toDataURL('image/webp', quality);
            if (webp.startsWith('data:image/webp')) return webp;
            return canvas.toDataURL('image/png');
          }
          return canvas.toDataURL('image/jpeg', quality);
        };
        try {
          let dataUrl = encode(keepAlpha ? 760 : 900, 0.76);
          if (dataUrl.length > 350_000) {
            dataUrl = encode(640, 0.62);
          }
          if (dataUrl.length > 350_000) {
            dataUrl = encode(480, 0.5);
          }
          resolve(dataUrl);
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error('Invalid image'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function randomRichHex(): string {
  const h = Math.floor(Math.random() * 360);
  const s = 68 + Math.floor(Math.random() * 22);
  const l = 38 + Math.floor(Math.random() * 16);
  const sNorm = s / 100;
  const lNorm = l / 100;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = lNorm - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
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
  const [cardPattern, setCardPattern] = useState<CardPatternStyle>(initial?.cardPattern ?? 'waves');
 const [isCustomGradient, setIsCustomGradient] = useState(
 Boolean(initial?.accentColor?.startsWith('linear-gradient('))
 );
 const parsedStops = parseCustomGradient(initial?.accentColor);
 const [stopCount, setStopCount] = useState<2 | 3>(parsedStops.length === 3 ? 3 : 2);
 const [activeStop, setActiveStop] = useState<0 | 1 | 2>(0);
 const [customStops, setCustomStops] = useState<[string, string, string]>([
 parsedStops[0] ?? '#4f46e5',
 parsedStops[1] ?? '#06b6d4',
 parsedStops[2] ?? '#7c3aed',
 ]);
 const [frontImageBase64, setFrontImageBase64] = useState(initial?.frontImageBase64 ?? '');
 const [backImageBase64, setBackImageBase64] = useState(initial?.backImageBase64 ?? '');
 const [saving, setSaving] = useState(false);
 const [ocrBusy, setOcrBusy] = useState(false);
 const [ocrStatus, setOcrStatus] = useState<string | null>(null);

 const scanPhotoForFields = async (dataUrl: string, overwrite = false) => {
 setOcrBusy(true);
 setOcrStatus('Scanning ID text locally in your browser...');
 try {
 const extracted = await runLocalIdOcr(dataUrl);
 let filledCount = 0;
 if (extracted.idType && (overwrite || !initial)) {
 setIdType(extracted.idType);
 filledCount++;
 }
 if (extracted.idNumber && (overwrite || !idNumber.trim())) {
 setIdNumber(extracted.idNumber);
 filledCount++;
 }
 if (extracted.fullName && (overwrite || !fullName.trim())) {
 setFullName(extracted.fullName);
 filledCount++;
 }
 if (extracted.issuingAgency && (overwrite || !issuingAgency.trim())) {
 setIssuingAgency(extracted.issuingAgency);
 filledCount++;
 }
 if (extracted.issueDate && (overwrite || !issueDate.trim())) {
        setIssueDate(extracted.issueDate);
        filledCount++;
      }
      if (extracted.expiryDate && (overwrite || !expiryDate.trim())) {
 setExpiryDate(extracted.expiryDate);
 filledCount++;
 }
 if (extracted.cvv && (overwrite || !cvv.trim())) {
 setCvv(extracted.cvv);
 filledCount++;
 }
 setOcrStatus(
 filledCount > 0
 ? `Auto-filled ${filledCount} field(s) locally — please verify before saving.`
 : 'Could not detect clear ID fields. You can fill them manually.'
 );
 } catch {
 setOcrStatus('Local OCR failed on this image.');
 } finally {
 setOcrBusy(false);
 }
 };

 const handleImageUpload = async (
 e: React.ChangeEvent<HTMLInputElement>,
 side: 'front' | 'back'
 ) => {
 const file = e.target.files?.[0];
 if (!file) return;
 const dataUrl = await compressImageToBase64(file);
 if (side === 'front') setFrontImageBase64(dataUrl);
 else setBackImageBase64(dataUrl);

 if (!initial && (!idNumber.trim() || !fullName.trim())) {
 await scanPhotoForFields(dataUrl, false);
 }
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
          cardPattern,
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
 <div className="fixed inset-0 !mt-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
 <div className="w-full max-w-5xl bg-white dark:bg-navy-900 rounded-none sm:rounded-2xl overflow-hidden animate-slide-up h-full max-h-screen sm:h-auto sm:max-h-[95vh] flex flex-col">
 <div className="px-6 py-4 pt-14 sm:pt-4 flex items-center justify-between">
 <div className="flex items-center gap-2.5">
            <button type="button" onClick={onClose} aria-label="Back" className="sm:hidden p-1.5 rounded-xl bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-200 shrink-0">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h2 className="text-base font-bold">
 {initial ? 'Edit Digital ID' : 'Add Digital ID'}
 </h2>
 </div>
          <button
            type="button"
            onClick={onClose}
            className="hidden sm:inline-flex p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800"
 >
 <X className="w-4 h-4" />
 </button>
 </div>

 <form onSubmit={handleSubmit} className="px-6 pb-6 pt-2 overflow-y-auto">
 <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
 <div className="space-y-4">
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 ID Type *
 </label>
 <CustomSelect
 value={idType}
 onChange={setIdType}
 options={ID_TYPES.map((t) => ({ value: t, label: getIdTypeLabel(t) }))}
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
 className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 font-mono text-sm outline-none focus:ring-2 focus:ring-indigo-500"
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
 className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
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
 className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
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
 className="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-navy-850 font-mono text-sm outline-none focus:ring-2 focus:ring-indigo-500"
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
 className="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-navy-850 font-mono text-sm outline-none focus:ring-2 focus:ring-indigo-500"
 />
 </div>
 </div>
 )}

 <div className="grid grid-cols-2 gap-4">
 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 {isCard ? 'Valid From (Optional)' : 'Issue Date'}
 </label>
 {isCard ? (
 <input
 type="text"
 value={issueDate}
 onChange={(e) => setIssueDate(e.target.value)}
 placeholder="MM/YY"
 className="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
 />
 ) : (
 <DatePickerModal
 value={issueDate}
 onChange={setIssueDate}
 label="Issue Date"
 placeholder="Select date"
 />
 )}
 </div>
 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 Expiry Date
 </label>
 {isCard ? (
 <input
 type="text"
 value={expiryDate}
 onChange={(e) => setExpiryDate(e.target.value)}
 placeholder="MM/YY"
 className="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
 />
 ) : (
 <DatePickerModal
 value={expiryDate}
 onChange={setExpiryDate}
 label="Expiry Date"
 placeholder="Select date"
 />
 )}
 </div>
 </div>

{(frontImageBase64 || backImageBase64) && (
 <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-indigo-500/10 text-xs">
 <span className="text-indigo-600 dark:text-indigo-300 font-medium">
 {ocrStatus ?? 'Extract text locally from attached ID photo (offline-safe)'}
 </span>
 <button
 type="button"
 disabled={ocrBusy}
 onClick={() => scanPhotoForFields(frontImageBase64 || backImageBase64, true)}
 className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-[11px] font-semibold shrink-0"
 >
 <Sparkles className="w-3 h-3" />
 {ocrBusy ? 'Scanning...' : 'Auto-Fill from Photo'}
 </button>
 </div>
 )}
 {!frontImageBase64 && !backImageBase64 && ocrStatus && (
 <p className="text-[11px] text-slate-500">{ocrStatus}</p>
 )}

 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 Notes
 </label>
 <textarea
 rows={2}
 value={notes}
 onChange={(e) => setNotes(e.target.value)}
 placeholder="RDO code, branch, or remarks..."
 className="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
 />
 </div>

 {/* Card Gradient Theme */}
 </div>
 <div className="space-y-4">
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
 className={`h-8 px-3 rounded-lg text-[11px] font-bold text-white transition-transform ${
 isCustomGradient
 ? 'scale-105 ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-navy-900'
 : 'opacity-80 hover:opacity-100'
 }`}
 >
 Custom
 </button>
 </div>

 {isCustomGradient && (
 <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-navy-850 space-y-3">
 <div className="flex items-center justify-between gap-2 flex-wrap">
 <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
 Custom Gradient
 </span>
 <div className="flex items-center gap-2">
 <button
 type="button"
 onClick={() => {
 const next: [string, string, string] = [
 randomRichHex(),
 randomRichHex(),
 randomRichHex(),
 ];
 setCustomStops(next);
 setAccentColor(`linear-gradient(135deg, ${next.slice(0, stopCount).join(', ')})`);
 }}
 className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-navy-900 hover:bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 text-[11px] font-semibold transition-colors"
 title="Generate Random Gradient"
 >
 <Shuffle className="w-3 h-3" /> Random
 </button>
 <div className="inline-flex rounded-lg bg-white dark:bg-navy-900 p-0.5">
 {([2, 3] as const).map((cnt) => (
 <button
 key={cnt}
 type="button"
 onClick={() => {
 setStopCount(cnt);
 if (activeStop >= cnt) setActiveStop(0);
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
 </div>

 {/* Live Gradient Preview */}
 <div
 className="h-7 w-full rounded-lg "
 style={{
 background: `linear-gradient(135deg, ${customStops
 .slice(0, stopCount)
 .join(', ')})`,
 }}
 />

 {/* Single Active Stop Selector */}
 <div className="flex items-center justify-between gap-2 flex-wrap">
 <div className="inline-flex rounded-xl bg-white dark:bg-navy-900 p-1 gap-1">
 {Array.from({ length: stopCount }).map((_, idx) => (
 <button
 key={idx}
 type="button"
 onClick={() => setActiveStop(idx as 0 | 1 | 2)}
 className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
 activeStop === idx
 ? 'bg-indigo-600 text-white'
 : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
 }`}
 >
 <span
 className="w-3 h-3 rounded-full shrink-0"
 style={{ backgroundColor: customStops[idx] }}
 />
 Color {idx + 1}
 </button>
 ))}
 </div>

 <div className="flex items-center gap-1.5">
 <label
 className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-navy-900 hover:bg-indigo-600/10 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
 title="Pick any custom color"
 >
 <Pipette className="w-3 h-3 text-indigo-500" />
 <span>Pick</span>
 <input
 type="color"
 value={
 /^#[0-9a-fA-F]{6}$/.test(customStops[activeStop])
 ? customStops[activeStop]
 : '#4f46e5'
 }
 onChange={(e) => {
 const val = e.target.value;
 const next: [string, string, string] = [...customStops] as [string, string, string];
 next[activeStop] = val;
 setCustomStops(next);
 setAccentColor(
 `linear-gradient(135deg, ${next.slice(0, stopCount).join(', ')})`
 );
 }}
 className="sr-only"
 />
 </label>

 <input
 type="text"
 value={customStops[activeStop]}
 onChange={(e) => {
 const val = e.target.value;
 const next: [string, string, string] = [...customStops] as [string, string, string];
 next[activeStop] = val;
 setCustomStops(next);
 if (/^#[0-9a-fA-F]{6}$/.test(val)) {
 setAccentColor(
 `linear-gradient(135deg, ${next.slice(0, stopCount).join(', ')})`
 );
 }
 }}
 className="w-24 px-2.5 py-1 rounded-lg bg-white dark:bg-navy-900 font-mono text-[11px] outline-none focus:ring-2 focus:ring-indigo-500"
 placeholder="#4f46e5"
 />
 </div>
 </div>

 {/* Single Color Palette */}
 <div className="flex flex-wrap gap-2">
 {COLOR_PALETTE.map((hex) => (
 <button
 key={hex}
 type="button"
 onClick={() => {
 const next: [string, string, string] = [...customStops] as [string, string, string];
 next[activeStop] = hex;
 setCustomStops(next);
 setAccentColor(
 `linear-gradient(135deg, ${next.slice(0, stopCount).join(', ')})`
 );
 }}
 style={{ backgroundColor: hex }}
 className={`w-7 h-7 rounded-full transition-transform ${
 customStops[activeStop].toLowerCase() === hex
 ? 'scale-110 ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-navy-950'
 : 'opacity-80 hover:opacity-100'
 }`}
 title={hex}
 />
 ))}
 </div>
 </div>
 )}
 </div>

 
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Card Pattern Style
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                  {CARD_PATTERNS.map((pat) => (
                    <button
                      key={pat.id}
                      type="button"
                      onClick={() => setCardPattern(pat.id)}
                      className={`relative overflow-hidden rounded-lg px-2 py-1.5 text-[10px] font-semibold text-white transition-transform ${
                        cardPattern === pat.id
                          ? 'scale-105 ring-2 ring-offset-1 ring-indigo-500 dark:ring-offset-navy-900'
                          : 'opacity-75 hover:opacity-100'
                      } ${accentColor.startsWith('linear-gradient(') ? '' : `bg-gradient-to-br ${accentColor}`}`}
                      style={accentColor.startsWith('linear-gradient(') ? { background: accentColor } : undefined}
                    >
                      <CardWavePattern pattern={pat.id} />
                      <span className="relative z-10">{pat.label}</span>
                    </button>
                  ))}
                </div>
              </div>

 </div>
 </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-navy-850 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Front Photo
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                  {frontImageBase64 && (
                    <button
                      type="button"
                      onClick={() => setFrontImageBase64('')}
                      className="px-2 py-1 rounded-lg text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10 transition-colors"
                    >
                      Remove
                    </button>
                  )}
                  <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-navy-900 hover:bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 text-[11px] font-semibold cursor-pointer transition-colors">
                    <ImagePlus className="w-3 h-3" />
                    <span>{frontImageBase64 ? 'Change' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'front')}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
              {frontImageBase64 ? (
                <img
                  src={frontImageBase64}
                  alt="Front ID Preview"
                  className="w-full h-48 sm:h-56 object-contain rounded-lg"
                />
              ) : (
                <p className="text-xs text-slate-400 py-4 text-center">No front photo attached</p>
              )}
            </div>

            <div className="p-3 rounded-xl bg-slate-100 dark:bg-navy-850 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Back Photo
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                  {backImageBase64 && (
                    <button
                      type="button"
                      onClick={() => setBackImageBase64('')}
                      className="px-2 py-1 rounded-lg text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10 transition-colors"
                    >
                      Remove
                    </button>
                  )}
                  <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-navy-900 hover:bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 text-[11px] font-semibold cursor-pointer transition-colors">
                    <ImagePlus className="w-3 h-3" />
                    <span>{backImageBase64 ? 'Change' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'back')}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
              {backImageBase64 ? (
                <img
                  src={backImageBase64}
                  alt="Back ID Preview"
                  className="w-full h-48 sm:h-56 object-contain rounded-lg"
                />
              ) : (
                <p className="text-xs text-slate-400 py-4 text-center">No back photo attached</p>
              )}
            </div>
          </div>

 <div className="flex justify-end gap-3 pt-4 mt-4">
 <button
 type="button"
 onClick={onClose}
 className="px-4 py-2 rounded-xl text-sm font-medium hover:bg-slate-50 dark:hover:bg-navy-800"
 >
 Cancel
 </button>
 <button
 type="submit"
 disabled={saving}
 className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold "
 >
 {saving ? 'Encrypting...' : initial ? 'Save Changes' : 'Save ID Card'}
 </button>
 </div>
 </form>
 </div>
 </div>
 );
};

