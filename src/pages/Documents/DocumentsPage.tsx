import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Download,
  Check,
  Edit3,
  ExternalLink,
  ArrowLeft,
  ChevronLeft,
  Eye,
  FileKey2,
  FileText,
  GraduationCap,
  Heart,
  Landmark,
  LayoutGrid,
  List,
  Printer,
  Search,
  ShieldCheck,
  Tag,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { useVault } from '@/contexts/VaultContext';
import { downloadAndDecryptDocument } from '@/services/documentService';
import { DEFAULT_CATEGORIES, type VaultDocument } from '@/types';
import { CustomSelect } from '@/components/common/CustomSelect';
import { PdfViewer } from '@/components/common/PdfViewer';
import docCatAll from '@/assets/doc-cat-all.png';
import docCatPdf from '@/assets/doc-cat-pdf.png';
import docCatImage from '@/assets/doc-cat-image.png';
import docCatOther from '@/assets/doc-cat-other.png';
import docsHeaderBgLight from '@/assets/docs-header-bg-light.jpg';
import docsHeaderBgDark from '@/assets/docs-header-bg-dark.jpg';
import plusFabIcon from '@/assets/plus-fab.png';
import plusFabLightIcon from '@/assets/plus-fab-light.png';
import { CardWavePattern } from '@/components/common/CardWavePattern';

const DOC_CARD_COLORS = [
  '#06b6d4',
  '#6366f1',
  '#ec4899',
  '#10b981',
  '#8b5cf6',
  '#f59e0b',
  '#ef4444',
  '#3b82f6',
];

export const DocumentsPage: React.FC = () => {
 const {
 documents,
 categories,
 uploadDocument,
 updateDocument,
 trashDocument,
 getActiveDek,
 logActivity,
 } = useVault();

 const [search, setSearch] = useState('');
 const [categoryFilter, setCategoryFilter] = useState('ALL');
 const [typeFilter, setTypeFilter] = useState<'ALL' | 'pdf' | 'docs' | 'image' | 'other'>('ALL');
 const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
 const [uploading, setUploading] = useState(false);
 const [error, setError] = useState<string | null>(null);
 const fileInputRef = useRef<HTMLInputElement | null>(null);

 // Pending upload modal state (allows setting a custom title before encrypting)
 const [pendingFile, setPendingFile] = useState<File | null>(null);
 const [uploadTitle, setUploadTitle] = useState('');
 const [uploadCategory, setUploadCategory] = useState('Other');

 // Edit title/category/replace file modal state
 const [editingDoc, setEditingDoc] = useState<VaultDocument | null>(null);
 const [editTitle, setEditTitle] = useState('');
 const [editCategory, setEditCategory] = useState('Other');
  const [editAccentColor, setEditAccentColor] = useState('#06b6d4');
 const [editReplacementFile, setEditReplacementFile] = useState<File | null>(null);

 // Viewer modal state
 const [viewingDoc, setViewingDoc] = useState<VaultDocument | null>(null);
 const [previewUrl, setPreviewUrl] = useState<string | null>(null);
 const [previewText, setPreviewText] = useState<string | null>(null);
 const [previewLoading, setPreviewLoading] = useState(false);
 const [zoom, setZoom] = useState(1);

 useEffect(() => {
 return () => {
 if (previewUrl) URL.revokeObjectURL(previewUrl);
 };
 }, [previewUrl]);

 const allCategories = [
 ...DEFAULT_CATEGORIES,
 ...categories.map((c) => c.name).filter((n) => !DEFAULT_CATEGORIES.includes(n as never)),
 ];

 const usedCategories = useMemo(() => {
   const set = new Set<string>();
   documents.forEach((d) => {
     if (!d.deletedAt && d.category) set.add(d.category);
   });
   return Array.from(set).sort();
 }, [documents]);

 const docTypeCounts = useMemo(() => {
   const nonDeleted = documents.filter((d) => !d.deletedAt);
   const pdf = nonDeleted.filter((d) => d.docType === 'pdf').length;
   const docs = nonDeleted.filter((d) => d.docType === 'txt' || d.docType === 'docx').length;
   const image = nonDeleted.filter((d) => d.docType === 'image').length;
   const other = nonDeleted.length - pdf - docs - image;
   const totalBytes = nonDeleted.reduce((sum, d) => sum + (d.size || 0), 0);
   return { all: nonDeleted.length, pdf, docs, image, other, totalBytes };
 }, [documents]);

 const activeDocs = useMemo(() => {
 const q = search.trim().toLowerCase();
 return documents
 .filter((d) => !d.deletedAt)
 .filter((d) => categoryFilter === 'ALL' || d.category === categoryFilter)
 .filter((d) => {
   if (typeFilter === 'ALL') return true;
   if (typeFilter === 'pdf') return d.docType === 'pdf';
   if (typeFilter === 'image') return d.docType === 'image';
   return d.docType !== 'pdf' && d.docType !== 'image';
 })
 .filter(
 (d) =>
 !q ||
 (d.title ?? '').toLowerCase().includes(q) ||
 d.name.toLowerCase().includes(q) ||
 d.category.toLowerCase().includes(q) ||
 d.tags.some((t) => t.toLowerCase().includes(q))
 );
 }, [documents, search, categoryFilter, typeFilter]);

 const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
 const file = e.target.files?.[0];
 if (!file) return;
 setError(null);
 const defaultTitle = file.name.replace(/\.[^.]+$/, '');
 setPendingFile(file);
 setUploadTitle(defaultTitle);
 setUploadCategory('Other');
 if (fileInputRef.current) fileInputRef.current.value = '';
 };

 const handleConfirmUpload = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!pendingFile) return;
 setUploading(true);
 setError(null);
 try {
 await uploadDocument(pendingFile, uploadCategory, [], uploadTitle.trim() || pendingFile.name);
 setPendingFile(null);
 setUploadTitle('');
 } catch (err) {
 setError(err instanceof Error ? err.message : 'Upload failed.');
 } finally {
 setUploading(false);
 }
 };

 const handleSaveEdit = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!editingDoc) return;
 setUploading(true);
 setError(null);
 try {
 if (editReplacementFile) {
 const newDoc = await uploadDocument(
 editReplacementFile,
 editCategory,
 editingDoc.tags,
 editTitle.trim() || editReplacementFile.name
 );
 if (editingDoc.favorite) {
 await updateDocument({ ...newDoc, favorite: editingDoc.favorite, accentColor: editAccentColor });
 }
 await trashDocument(editingDoc.id);
 } else {
 await updateDocument({
 ...editingDoc,
 title: editTitle.trim() || editingDoc.name,
 category: editCategory,
          accentColor: editAccentColor,
 });
 }
 setEditReplacementFile(null);
 setEditingDoc(null);
 } catch (err) {
 setError(err instanceof Error ? err.message : 'Failed to update document.');
 } finally {
 setUploading(false);
 }
 };

 const closeViewer = () => {
 if (previewUrl) URL.revokeObjectURL(previewUrl);
 setPreviewUrl(null);
 setPreviewText(null);
 setZoom(1);
 setViewingDoc(null);
 };

 const handleView = async (docItem: VaultDocument) => {
 const dek = getActiveDek();
 if (!dek) return;
 setError(null);
 if (previewUrl) URL.revokeObjectURL(previewUrl);
 setPreviewUrl(null);
 setPreviewText(null);
 setZoom(1);
 setViewingDoc(docItem);
 setPreviewLoading(true);
 try {
 const blob = await downloadAndDecryptDocument(docItem, dek);
 if (docItem.docType === 'txt') {
 const text = await blob.text();
 setPreviewText(text);
 } else if (docItem.docType === 'pdf' || docItem.docType === 'image') {
 const url = URL.createObjectURL(blob);
 setPreviewUrl(url);
 }
 } catch (err) {
 setError(err instanceof Error ? err.message : 'Failed to decrypt document.');
 setViewingDoc(null);
 } finally {
 setPreviewLoading(false);
 }
 };

 const blobToBase64 = (blob: Blob): Promise<string> =>
   new Promise((resolve, reject) => {
     const reader = new FileReader();
     reader.onloadend = () => {
       const res = reader.result as string;
       resolve(res.split(',')[1] || '');
     };
     reader.onerror = reject;
     reader.readAsDataURL(blob);
   });

 const handleDownload = async (docItem: VaultDocument) => {
 const dek = getActiveDek();
 if (!dek) return;
 setError(null);
 try {
 const blob = await downloadAndDecryptDocument(docItem, dek);
 if (Capacitor.isNativePlatform()) {
   const base64 = await blobToBase64(blob);
   const safeName = docItem.name.replace(/[^a-zA-Z0-9._-]/g, '_');
   const saved = await Filesystem.writeFile({
     path: safeName,
     data: base64,
     directory: Directory.Cache,
   });
   await Share.share({
     title: docItem.name,
     files: [saved.uri],
   });
 } else {
   const url = URL.createObjectURL(blob);
   const a = document.createElement('a');
   a.href = url;
   a.download = docItem.name;
   a.click();
   URL.revokeObjectURL(url);
 }
 await logActivity('document_download', `Decrypted & downloaded: ${docItem.name}`);
 } catch (err) {
 setError(err instanceof Error ? err.message : 'Failed to decrypt document.');
 }
 };

 const formatSize = (bytes: number) => {
 if (bytes < 1024) return `${bytes} B`;
 if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
 return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
 };

  return (
    <div className="space-y-6 pb-24 animate-fade-in">
      {/* Header Banner */}
      <div className="relative overflow-hidden -mx-4 sm:-mx-6 lg:-mx-8 rounded-none sm:rounded-2xl p-4 pb-10 sm:p-6 sm:pb-12">
        <div
          className="absolute inset-0 pointer-events-none bg-cover bg-right bg-[image:var(--docs-bg-light)] dark:bg-[image:var(--docs-bg-dark)]"
          style={{
            '--docs-bg-light': `url(${docsHeaderBgLight})`,
            '--docs-bg-dark': `url(${docsHeaderBgDark})`,
            maskImage: 'linear-gradient(to bottom, transparent 0%, black 20%, black 75%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 20%, black 75%, transparent 100%)',
          } as React.CSSProperties}
        />
        <div className="relative z-10 max-w-[75%]">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Secured{' '}
            <span className="bg-gradient-to-r from-purple-600 to-fuchsia-500 bg-clip-text text-transparent">
              Docs
            </span>
          </h1>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
            <ShieldCheck className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
            {activeDocs.length} encrypted document(s)
          </p>
        </div>
      </div>

      {/* File Type Filter Cards */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { id: 'ALL' as const, label: 'All Files', count: docTypeCounts.all, img: docCatAll },
          { id: 'pdf' as const, label: 'PDFs', count: docTypeCounts.pdf, img: docCatPdf },
          { id: 'image' as const, label: 'Images', count: docTypeCounts.image, img: docCatImage },
          { id: 'other' as const, label: 'Others', count: docTypeCounts.all - docTypeCounts.pdf - docTypeCounts.image, img: docCatOther },
        ].map((item) => {
          const active = typeFilter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTypeFilter(item.id)}
              className={`px-2 py-2.5 rounded-2xl flex flex-col items-center gap-1 transition-all ${
                active
                  ? 'bg-gradient-to-br from-purple-600 to-fuchsia-500 text-white shadow-md shadow-purple-500/25'
                  : 'bg-white/85 dark:bg-white/10 backdrop-blur-md text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-white/15'
              }`}
            >
              <img src={item.img} alt={item.label} className="w-9 h-9 object-contain" />
              <span className="text-[11px] font-semibold leading-tight truncate max-w-full">{item.label}</span>
              <span className={`text-[10px] ${active ? 'text-white/85' : 'text-slate-400'}`}>
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search Bar & View Toggle */}
      <div className="flex items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 z-10 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search encrypted documents..."
            className="w-full pl-11 pr-4 py-3 rounded-full bg-white/85 dark:bg-white/10 backdrop-blur-md text-sm outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
        <div className="flex items-center p-1 rounded-full bg-white/85 dark:bg-white/10 backdrop-blur-md shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`p-2 rounded-full transition-colors ${
              viewMode === 'grid'
                ? 'bg-gradient-to-r from-purple-600 to-fuchsia-500 text-white'
                : 'text-slate-500 dark:text-slate-300'
            }`}
            aria-label="Grid view"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`p-2 rounded-full transition-colors ${
              viewMode === 'list'
                ? 'bg-gradient-to-r from-purple-600 to-fuchsia-500 text-white'
                : 'text-slate-500 dark:text-slate-300'
            }`}
            aria-label="List view"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Smart Category Filter Pills */}
      {usedCategories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {['ALL', ...usedCategories].map((cat) => {
            const active = categoryFilter === cat;
            const lower = cat.toLowerCase();
            const CatIcon =
              cat === 'ALL'
                ? LayoutGrid
                : lower.includes('edu') || lower.includes('school')
                ? GraduationCap
                : lower.includes('work') || lower.includes('job') || lower.includes('biz')
                ? Briefcase
                : lower.includes('fin') || lower.includes('bank') || lower.includes('tax')
                ? Landmark
                : lower.includes('health') || lower.includes('med')
                ? Heart
                : lower.includes('gov') || lower.includes('legal') || lower.includes('id')
                ? ShieldCheck
                : Tag;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-gradient-to-r from-purple-600 to-fuchsia-500 text-white shadow-md shadow-purple-500/25'
                    : 'bg-white/85 dark:bg-white/10 backdrop-blur-md text-slate-600 dark:text-slate-100 hover:bg-white dark:hover:bg-white/15'
                }`}
              >
                <CatIcon className="w-3.5 h-3.5 shrink-0" />
                {cat === 'ALL' ? 'All' : cat}
              </button>
            );
          })}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.txt,.docx,image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Floating Upload Button */}
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading}
        aria-label="Upload Document"
        className="fixed right-5 bottom-28 lg:bottom-8 z-30 w-11 h-11 bg-transparent disabled:opacity-50 flex items-center justify-center active:scale-95 transition-transform"
      >
        <img src={plusFabLightIcon} alt="Add" className="w-11 h-11 object-contain block dark:hidden" />
        <img src={plusFabIcon} alt="Add" className="w-11 h-11 object-contain hidden dark:block" />
      </button>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs">
          {error}
        </div>
      )}

 {activeDocs.length === 0 ? (
 <div className="p-12 rounded-2xl bg-white dark:bg-navy-900 text-center space-y-3">
 <div className="w-12 h-12 mx-auto rounded-2xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center">
 <FileKey2 className="w-6 h-6" />
 </div>
 <h3 className="text-base font-bold">No secure documents yet</h3>
 <p className="text-xs text-slate-500 max-w-sm mx-auto">
 Upload passports, tax PDFs, contracts, or recovery images. Files are encrypted with
 AES-256-GCM before leaving your browser.
 </p>
 </div>
 ) : (
 <div className={viewMode === 'list' ? 'flex flex-col' : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'}>
 {activeDocs.map((docItem, idx) => {
 const displayTitle = docItem.title || docItem.name;
 const accent = docItem.accentColor || DOC_CARD_COLORS[idx % DOC_CARD_COLORS.length];
 const patterns = ['waves', 'bubbles', 'dots', 'rings'] as const;
 const pattern = patterns[idx % patterns.length];
 const docImg = docItem.docType === 'pdf' ? docCatPdf : docItem.docType === 'image' ? docCatImage : docCatOther;
 if (viewMode === 'list') {
   return (
     <div
       key={docItem.id}
       className={`px-4 py-4 flex items-center justify-between gap-3 transition-colors ${
         idx % 2 === 0
           ? 'bg-white/75 dark:bg-navy-900/75'
           : 'bg-slate-200/55 dark:bg-navy-800/55'
       }`}
     >
       <div className="flex items-center gap-3 min-w-0 flex-1" onClick={() => handleView(docItem)}>
         <img src={docImg} alt={docItem.docType} className="w-7 h-7 object-contain shrink-0" />
         <div className="min-w-0">
           <h3 className="text-sm font-semibold truncate">{displayTitle}</h3>
           <p className="text-[11px] text-slate-500 truncate">
             {formatSize(docItem.size)} • {docItem.category} • {new Date(docItem.createdAt).toLocaleDateString()}
           </p>
         </div>
       </div>
       <div className="flex items-center gap-1 shrink-0">
         <button
           type="button"
           onClick={() => {
             setEditingDoc(docItem);
             setEditTitle(docItem.title || docItem.name);
             setEditCategory(docItem.category);
             setEditAccentColor(docItem.accentColor || '#06b6d4');
             setEditReplacementFile(null);
           }}
           className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-navy-800"
           aria-label="Edit"
         >
           <Edit3 className="w-4 h-4" />
         </button>
         <button type="button" onClick={() => handleView(docItem)} className="p-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-navy-800" aria-label="View">
           <Eye className="w-4 h-4" />
         </button>
         <button type="button" onClick={() => handleDownload(docItem)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-navy-800" aria-label="Download">
           <Download className="w-4 h-4" />
         </button>
       </div>
     </div>
   );
 }
 return (
 <div
 key={docItem.id}
 className="relative overflow-hidden p-4 sm:p-5 rounded-2xl bg-white dark:bg-navy-900 shadow-sm flex flex-col justify-between gap-3.5"
 >
 <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `radial-gradient(circle at top right, ${accent}2e 0%, transparent 55%), linear-gradient(135deg, ${accent}14 0%, transparent 60%, ${accent}28 100%)`,
                  }}
                />
                <div className="text-slate-900/10 dark:text-white/15">
                  <CardWavePattern pattern={pattern} />
                </div>
                <div className="relative z-10 flex items-start justify-between gap-3">
 <div className="flex items-center gap-3 min-w-0">
 <img src={docImg} alt={docItem.docType} className="w-8 h-8 object-contain shrink-0" />
 <div className="min-w-0">
 <h3 className="text-sm font-bold truncate">{displayTitle}</h3>
 <p className="text-[11px] text-slate-500 truncate">
 {docItem.title && docItem.title !== docItem.name ? `${docItem.name} • ` : ''}
 {formatSize(docItem.size)} • {docItem.category}
 </p>
 </div>
 </div>
 <div className="flex items-center gap-0.5 shrink-0">
 <button
 onClick={() => {
 setEditingDoc(docItem);
 setEditTitle(docItem.title || docItem.name);
 setEditCategory(docItem.category);
                        setEditAccentColor(docItem.accentColor || '#06b6d4');
 setEditReplacementFile(null);
 }}
 className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
 title="Edit Title"
 >
 <Edit3 className="w-3.5 h-3.5" />
 </button>
 </div>
 </div>

 <div className="relative z-10 flex items-center justify-between pt-2 gap-2">
 <div className="flex items-center gap-3">
 <button
 onClick={() => handleView(docItem)}
 className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
 >
 <Eye className="w-3.5 h-3.5" /> View
 </button>
 <button
 onClick={() => handleDownload(docItem)}
 className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-indigo-500"
 >
 <Download className="w-3.5 h-3.5" /> Download
 </button>
 </div>
 <button
 onClick={() => trashDocument(docItem.id)}
 className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-500"
 title="Move to Trash"
 >
 <Trash2 className="w-4 h-4" />
 </button>
 </div>
 </div>
 );
 })}
 </div>
 )}

 {/* Upload Title & Category Modal */}
 {pendingFile && (
 <div
 className="fixed inset-0 !mt-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
 onClick={() => !uploading && setPendingFile(null)}
 >
 <form
 onSubmit={handleConfirmUpload}
 onClick={(e) => e.stopPropagation()}
 className="w-full max-w-md bg-white dark:bg-navy-900 rounded-none sm:rounded-2xl p-6 pt-[max(env(safe-area-inset-top),48px)] sm:pt-6 space-y-4 animate-slide-up h-full max-h-screen sm:h-auto overflow-y-auto"
 >
 <div className="flex items-center justify-between">
 <div className="flex items-center gap-2.5">
                <button type="button" onClick={() => setPendingFile(null)} className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-navy-800 text-xs font-semibold shrink-0">
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <h2 className="text-base font-bold">Upload Secure Document</h2>
              </div>
 <button
 type="button"
 onClick={() => setPendingFile(null)}
 className="hidden sm:inline-flex p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800"
 >
 <X className="w-4 h-4" />
 </button>
 </div>

 {pendingFile.type.startsWith('image/') ? (
   <div className="rounded-xl overflow-hidden bg-slate-100 dark:bg-navy-850 max-h-48 flex items-center justify-center">
     <img
       src={URL.createObjectURL(pendingFile)}
       alt={pendingFile.name}
       className="max-h-48 w-auto object-contain"
     />
   </div>
 ) : (
   <div className="p-3 rounded-xl bg-slate-100 dark:bg-navy-850 flex items-center gap-3">
     <FileText className="w-8 h-8 text-purple-500 shrink-0" />
     <div className="min-w-0">
       <p className="text-xs font-semibold truncate">{pendingFile.name}</p>
       <p className="text-[11px] text-slate-500">{formatSize(pendingFile.size)}</p>
     </div>
   </div>
 )}

 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 Document Title *
 </label>
 <input
 type="text"
 required
 autoFocus
 value={uploadTitle}
 onChange={(e) => setUploadTitle(e.target.value)}
 placeholder="e.g. SSS Screenshot"
 className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
 />
 <p className="text-[11px] text-slate-400 mt-1 truncate">
 File: {pendingFile.name} ({formatSize(pendingFile.size)})
 </p>
 </div>

 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 Category
 </label>
 <CustomSelect
 value={uploadCategory}
 onChange={setUploadCategory}
 options={allCategories.map((c) => ({ value: c, label: c }))}
 />
 </div>

 <div className="flex justify-end gap-3 pt-2">
 <button
 type="button"
 disabled={uploading}
 onClick={() => setPendingFile(null)}
 className="px-4 py-2 rounded-xl text-sm font-medium"
 >
 Cancel
 </button>
 <button
 type="submit"
 disabled={uploading}
 className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold"
 >
 {uploading ? 'Encrypting...' : 'Encrypt & Upload'}
 </button>
 </div>
 </form>
 </div>
 )}

 {/* Edit Document Title & Category Modal */}
 {editingDoc && (
 <div
 className="fixed inset-0 !mt-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
 onClick={() => setEditingDoc(null)}
 >
 <form
 onSubmit={handleSaveEdit}
 onClick={(e) => e.stopPropagation()}
 className="w-full max-w-md bg-white dark:bg-navy-900 rounded-none sm:rounded-2xl p-6 pt-[max(env(safe-area-inset-top),48px)] sm:pt-6 space-y-4 animate-slide-up h-full max-h-screen sm:h-auto overflow-y-auto"
 >
 <div className="flex items-center justify-between">
 <div className="flex items-center gap-2.5">
                <button type="button" onClick={() => setEditingDoc(null)} aria-label="Back" className="sm:hidden p-1.5 rounded-xl bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-200 shrink-0">
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <h2 className="text-base font-bold">Edit Document Details</h2>
              </div>
 <button
 type="button"
 onClick={() => setEditingDoc(null)}
 className="hidden sm:inline-flex p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800"
 >
 <X className="w-4 h-4" />
 </button>
 </div>

 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 Document Title *
 </label>
 <input
 type="text"
 required
 autoFocus
 value={editTitle}
 onChange={(e) => setEditTitle(e.target.value)}
 placeholder="e.g. SSS Screenshot"
 className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
 />
 </div>

 <div>
 <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
 Category
 </label>
 <CustomSelect
 value={editCategory}
 onChange={setEditCategory}
 options={allCategories.map((c) => ({ value: c, label: c }))}
 />
 </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                  Card Background Color
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {DOC_CARD_COLORS.map((swatch) => {
                    const selected = editAccentColor === swatch;
                    return (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => setEditAccentColor(swatch)}
                        aria-label={`Select color ${swatch}`}
                        className={`w-7 h-7 rounded-xl flex items-center justify-center text-white transition-transform ${
                          selected
                            ? 'scale-110 ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-navy-900'
                            : 'opacity-80 hover:opacity-100 hover:scale-105'
                        }`}
                        style={{ backgroundColor: swatch }}
                      >
                        {selected && <Check className="w-3.5 h-3.5" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Replace File / Screenshot (Optional)
 </label>
 <label className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-850 cursor-pointer text-xs">
 <span className="truncate text-slate-600 dark:text-slate-300">
 {editReplacementFile
 ? `Selected: ${editReplacementFile.name}`
 : `Current: ${editingDoc.name}`}
 </span>
 <span className="text-indigo-600 dark:text-indigo-400 font-semibold shrink-0">
 Choose File
 </span>
 <input
 type="file"
 accept=".pdf,.txt,.docx,image/*"
 onChange={(e) => setEditReplacementFile(e.target.files?.[0] ?? null)}
 className="hidden"
 />
 </label>
 </div>

 <div className="flex justify-end gap-3 pt-2">
 <button
 type="button"
 disabled={uploading}
 onClick={() => {
 setEditingDoc(null);
 setEditReplacementFile(null);
 }}
 className="px-4 py-2 rounded-xl text-sm font-medium"
 >
 Cancel
 </button>
 <button
 type="submit"
 disabled={uploading}
 className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold"
 >
 {uploading ? 'Saving...' : 'Save Changes'}
 </button>
 </div>
 </form>
 </div>
 )}

 {/* In-App Decrypted Document Viewer */}
 {viewingDoc && (
 <div
 className="fixed inset-0 !mt-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-0"
 onClick={closeViewer}
 >
 <div
 className="w-full h-full bg-white dark:bg-navy-900 rounded-none overflow-hidden flex flex-col animate-slide-up"
 onClick={(e) => e.stopPropagation()}
 >
 <div className="px-4 sm:px-6 pt-[max(env(safe-area-inset-top),28px)] pb-3 flex flex-col gap-2.5 border-b border-slate-200/70 dark:border-navy-800">
   <div className="grid grid-cols-[32px_1fr_32px] items-center gap-2 min-w-0">
     <button
       type="button"
       onClick={closeViewer}
       aria-label="Back"
       className="p-1.5 rounded-xl bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-200 flex items-center justify-center"
     >
       <ChevronLeft className="w-5 h-5" />
     </button>
     <h2 className="text-base font-bold truncate text-center">
       {viewingDoc.title || viewingDoc.name}
     </h2>
     <div />
   </div>
   <div className="flex items-center gap-2 flex-wrap">
     {viewingDoc.docType !== 'image' && (
       <button
         type="button"
         onClick={() => handleDownload(viewingDoc)}
         className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 text-xs font-semibold"
       >
         <ExternalLink className="w-3.5 h-3.5" /> Open external
       </button>
     )}
     <button
       type="button"
       onClick={() => (Capacitor.isNativePlatform() ? handleDownload(viewingDoc) : window.print())}
       className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 text-xs font-semibold"
     >
       <Printer className="w-3.5 h-3.5" /> Print
     </button>
     <button
       type="button"
       onClick={() => handleDownload(viewingDoc)}
       className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white text-xs font-semibold"
     >
       <Download className="w-3.5 h-3.5" /> Download
     </button>
     {(viewingDoc.docType === 'pdf' || viewingDoc.docType === 'image') && (
       <div className="inline-flex items-center gap-1 ml-auto bg-slate-100 dark:bg-navy-800 rounded-xl px-1.5 py-1">
         <button
           type="button"
           onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
           className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-navy-700"
           aria-label="Zoom out"
         >
           <ZoomOut className="w-3.5 h-3.5" />
         </button>
         <span className="text-[11px] font-semibold px-1">{Math.round(zoom * 100)}%</span>
         <button
           type="button"
           onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
           className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-navy-700"
           aria-label="Zoom in"
         >
           <ZoomIn className="w-3.5 h-3.5" />
         </button>
       </div>
     )}
   </div>
 </div>

 <div
 className={`flex-1 overflow-y-auto bg-slate-100 dark:bg-navy-850 ${
 viewingDoc.docType === 'pdf' && previewUrl ? 'p-0' : 'p-4 sm:p-6'
 }`}
 >
 {previewLoading ? (
 <div className="h-full py-20 flex flex-col items-center justify-center gap-3">
 <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
 <span className="text-xs text-slate-500">Decrypting document...</span>
 </div>
 ) : viewingDoc.docType === 'pdf' && previewUrl ? (
 <div className="w-full h-full overflow-auto">
   <div style={{ width: `${zoom * 100}%`, minWidth: '100%' }}>
     <PdfViewer url={previewUrl} />
   </div>
 </div>
 ) : viewingDoc.docType === 'image' && previewUrl ? (
 <div className="w-full h-full overflow-auto p-4">
   <img
     src={previewUrl}
     alt={viewingDoc.title || viewingDoc.name}
     style={{ width: `${zoom * 100}%`, maxWidth: 'none' }}
     className="mx-auto rounded-xl object-contain"
   />
 </div>
 ) : viewingDoc.docType === 'txt' && previewText !== null ? (
 <pre className="p-4 rounded-xl bg-white dark:bg-navy-900 font-mono text-xs whitespace-pre-wrap break-words h-full overflow-y-auto">
 {previewText}
 </pre>
 ) : (
 <div className="py-16 text-center space-y-3">
 <p className="text-sm font-semibold">
 In-browser preview is not supported for .{viewingDoc.docType} files.
 </p>
 <button
 onClick={() => handleDownload(viewingDoc)}
 className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
 >
 <Download className="w-4 h-4" /> Download File to Open
 </button>
 </div>
 )}
 </div>
 </div>
 </div>
 )}
 </div>
 );
};
