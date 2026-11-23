import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  File,
  FileImage,
  FileKey2,
  FileText,
  Search,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useVault } from '@/contexts/VaultContext';
import { downloadAndDecryptDocument } from '@/services/documentService';
import { DEFAULT_CATEGORIES, type VaultDocument } from '@/types';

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
          d.name.toLowerCase().includes(q) ||
          d.category.toLowerCase().includes(q) ||
          d.tags.some((t) => t.toLowerCase().includes(q))
      );
  }, [documents, search]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      await uploadDocument(file, selectedCategory, []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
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
            PDF, TXT, DOCX & Images encrypted locally before upload
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 text-xs outline-none"
          >
            {allCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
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
            {uploading ? 'Encrypting & Uploading...' : 'Upload File'}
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
          placeholder="Search encrypted documents..."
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
                      <h3 className="text-sm font-bold truncate">{docItem.name}</h3>
                      <p className="text-[11px] text-slate-500">
                        {formatSize(docItem.size)} • {docItem.category}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => updateDocument({ ...docItem, favorite: !docItem.favorite })}
                    className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        docItem.favorite ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => handleDownload(docItem)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    <Download className="w-3.5 h-3.5" /> Decrypt & Download
                  </button>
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
    </div>
  );
};

