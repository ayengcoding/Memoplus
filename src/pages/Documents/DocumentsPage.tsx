import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Edit3,
  ExternalLink,
  Eye,
  File,
  FileImage,
  FileKey2,
  FileText,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useVault } from '@/contexts/VaultContext';
import { downloadAndDecryptDocument } from '@/services/documentService';
import { DEFAULT_CATEGORIES, type VaultDocument } from '@/types';
import { CustomSelect } from '@/components/common/CustomSelect';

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
  const [selectedCategory, setSelectedCategory] = useState('Other');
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
  const [editReplacementFile, setEditReplacementFile] = useState<File | null>(null);

  // Viewer modal state
  const [viewingDoc, setViewingDoc] = useState<VaultDocument | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewText, setPreviewText] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const allCategories = [
    ...DEFAULT_CATEGORIES,
    ...categories.map((c) => c.name).filter((n) => !DEFAULT_CATEGORIES.includes(n as never)),
  ];

  const activeDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents
      .filter((d) => !d.deletedAt)
      .filter(
        (d) =>
          !q ||
          (d.title ?? '').toLowerCase().includes(q) ||
          d.name.toLowerCase().includes(q) ||
          d.category.toLowerCase().includes(q) ||
          d.tags.some((t) => t.toLowerCase().includes(q))
      );
  }, [documents, search]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const defaultTitle = file.name.replace(/\.[^.]+$/, '');
    setPendingFile(file);
    setUploadTitle(defaultTitle);
    setUploadCategory(selectedCategory);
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
          await updateDocument({ ...newDoc, favorite: true });
        }
        await trashDocument(editingDoc.id);
      } else {
        await updateDocument({
          ...editingDoc,
          title: editTitle.trim() || editingDoc.name,
          category: editCategory,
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
    setViewingDoc(null);
  };

  const handleView = async (docItem: VaultDocument) => {
    const dek = getActiveDek();
    if (!dek) return;
    setError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPreviewText(null);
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

  const handleDownload = async (docItem: VaultDocument) => {
    const dek = getActiveDek();
    if (!dek) return;
    setError(null);
    try {
      const blob = await downloadAndDecryptDocument(docItem, dek);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = docItem.name;
      a.click();
      URL.revokeObjectURL(url);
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

  const getIcon = (type: VaultDocument['docType']) => {
    if (type === 'image') return FileImage;
    if (type === 'txt' || type === 'pdf') return FileText;
    return File;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Secure Documents</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            PDF, TXT, DOCX &amp; Images encrypted locally before upload
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CustomSelect
            size="sm"
            value={selectedCategory}
            onChange={setSelectedCategory}
            options={allCategories.map((c) => ({ value: c, label: c }))}
            className="w-40"
          />
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.docx,image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold shadow-lg shadow-indigo-500/20"
          >
            <Upload className="w-4 h-4" />
            Upload File
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs">
          {error}
        </div>
      )}

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search encrypted documents by title or filename..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {activeDocs.length === 0 ? (
        <div className="p-12 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeDocs.map((docItem) => {
            const Icon = getIcon(docItem.docType);
            const displayTitle = docItem.title || docItem.name;
            return (
              <div
                key={docItem.id}
                className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-500 shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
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
                      onClick={() => updateDocument({ ...docItem, favorite: !docItem.favorite })}
                      className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800"
                      title="Favorite"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          docItem.favorite ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                        }`}
                      />
                    </button>
                    <button
                      onClick={() => {
                        setEditingDoc(docItem);
                        setEditTitle(docItem.title || docItem.name);
                        setEditCategory(docItem.category);
                        setEditReplacementFile(null);
                      }}
                      className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      title="Edit Title"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 gap-2">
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => !uploading && setPendingFile(null)}
        >
          <form
            onSubmit={handleConfirmUpload}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4 animate-slide-up"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Upload Secure Document</h2>
              <button
                type="button"
                onClick={() => setPendingFile(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800"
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
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder="e.g. SSS Screenshot"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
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
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setEditingDoc(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4 animate-slide-up"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Edit Document Details</h2>
              <button
                type="button"
                onClick={() => setEditingDoc(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800"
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
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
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
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Replace File / Screenshot (Optional)
              </label>
              <label className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 cursor-pointer text-xs">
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
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2 sm:p-4"
          onClick={closeViewer}
        >
          <div
            className="w-full h-full bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-bold truncate">
                  {viewingDoc.title || viewingDoc.name}
                </h2>
                <p className="text-xs text-slate-500">
                  {formatSize(viewingDoc.size)} • {viewingDoc.category} • Decrypted in memory
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {viewingDoc.docType === 'pdf' && previewUrl && (
                  <button
                    onClick={() => window.open(previewUrl, '_blank', 'noopener')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-navy-800 text-xs font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Default PDF Reader</span>
                  </button>
                )}
                <button
                  onClick={() => handleDownload(viewingDoc)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </button>
                <button
                  onClick={closeViewer}
                  className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-navy-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              className={`flex-1 overflow-y-auto bg-slate-50 dark:bg-navy-950/60 ${
                viewingDoc.docType === 'pdf' && previewUrl ? 'p-0' : 'p-4 sm:p-6'
              }`}
            >
              {previewLoading ? (
                <div className="h-full py-20 flex flex-col items-center justify-center gap-3">
                  <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs text-slate-500">Decrypting document...</span>
                </div>
              ) : viewingDoc.docType === 'pdf' && previewUrl ? (
                <iframe
                  src={previewUrl}
                  title={viewingDoc.title || viewingDoc.name}
                  className="w-full h-full border-0 bg-white"
                />
              ) : viewingDoc.docType === 'image' && previewUrl ? (
                <img
                  src={previewUrl}
                  alt={viewingDoc.title || viewingDoc.name}
                  className="max-h-full max-w-full mx-auto rounded-xl object-contain shadow-md"
                />
              ) : viewingDoc.docType === 'txt' && previewText !== null ? (
                <pre className="p-4 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 font-mono text-xs whitespace-pre-wrap break-words h-full overflow-y-auto">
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
