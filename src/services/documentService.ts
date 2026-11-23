import { decryptBytes, decryptJson, encryptBytes, encryptJson } from './encryption';
import {
  deleteCollectionRecord,
  fetchCollectionRecords,
  upsertCollectionRecord,
} from '@/firebase/firestore';
import {
  deleteEncryptedFile,
  downloadEncryptedFile,
  uploadEncryptedFile,
} from '@/firebase/storage';
import {
  cacheEncryptedRecords,
  deleteCachedRecord,
  getCachedEncryptedRecords,
  putCachedRecord,
} from './indexedDb';
import type {
  DocumentData,
  EncryptedDocumentRecord,
  SupportedDocType,
  VaultDocument,
} from '@/types';

export function detectDocType(mimeType: string, fileName: string): SupportedDocType | null {
  const lower = fileName.toLowerCase();
  if (mimeType === 'application/pdf' || lower.endsWith('.pdf')) return 'pdf';
  if (mimeType === 'text/plain' || lower.endsWith('.txt')) return 'txt';
  if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    lower.endsWith('.docx')
  ) {
    return 'docx';
  }
  if (mimeType.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg)$/i.test(lower)) {
    return 'image';
  }
  return null;
}

export async function loadEncryptedDocuments(uid: string): Promise<EncryptedDocumentRecord[]> {
  if (navigator.onLine) {
    try {
      const remote = await fetchCollectionRecords<EncryptedDocumentRecord>(uid, 'documents');
      await cacheEncryptedRecords('documents', uid, remote);
      return remote;
    } catch {
      // Fallback
    }
  }
  return getCachedEncryptedRecords<EncryptedDocumentRecord>('documents', uid);
}

export async function decryptDocumentRecords(
  records: EncryptedDocumentRecord[],
  dek: CryptoKey
): Promise<VaultDocument[]> {
  const decrypted: VaultDocument[] = [];
  for (const rec of records) {
    try {
      const data = await decryptJson<DocumentData>(rec, dek);
      decrypted.push({
        id: rec.id,
        ...data,
        favorite: rec.favorite,
        deletedAt: rec.deletedAt,
        createdAt: rec.createdAt,
        updatedAt: rec.updatedAt,
      });
    } catch {
      // Skip corrupted
    }
  }
  return decrypted.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function encryptAndUploadDocument(
  uid: string,
  dek: CryptoKey,
  file: File,
  category: string,
  tags: string[]
): Promise<VaultDocument> {
  const docType = detectDocType(file.type, file.name);
  if (!docType) {
    throw new Error('Unsupported file type. Supported types: PDF, TXT, DOCX, Images.');
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('File exceeds the 20 MB maximum size limit.');
  }

  const docId = crypto.randomUUID();
  const rawBuffer = await file.arrayBuffer();
  const { encryptedBuffer, iv: fileIv } = await encryptBytes(rawBuffer, dek);
  const storagePath = await uploadEncryptedFile(uid, docId, encryptedBuffer);

  const now = Date.now();
  const docMeta: DocumentData = {
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    category,
    tags,
    fileIv,
    storagePath,
    docType,
  };

  const payload = await encryptJson<DocumentData>(docMeta, dek);
  const encryptedRecord: EncryptedDocumentRecord = {
    id: docId,
    ...payload,
    favorite: false,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  await putCachedRecord('documents', uid, encryptedRecord);
  await upsertCollectionRecord(uid, 'documents', encryptedRecord);

  return {
    id: docId,
    ...docMeta,
    favorite: false,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

export async function downloadAndDecryptDocument(
  docItem: VaultDocument,
  dek: CryptoKey
): Promise<Blob> {
  const encryptedBuffer = await downloadEncryptedFile(docItem.storagePath);
  const decryptedBuffer = await decryptBytes(encryptedBuffer, docItem.fileIv, dek);
  return new Blob([decryptedBuffer], { type: docItem.mimeType });
}

export async function updateDocumentRecord(
  uid: string,
  dek: CryptoKey,
  docItem: VaultDocument
): Promise<void> {
  const { id, favorite, deletedAt, createdAt, updatedAt, ...meta } = docItem;
  const payload = await encryptJson<DocumentData>(meta, dek);
  const encryptedRecord: EncryptedDocumentRecord = {
    id,
    ...payload,
    favorite,
    deletedAt,
    createdAt,
    updatedAt,
  };
  await putCachedRecord('documents', uid, encryptedRecord);
  await upsertCollectionRecord(uid, 'documents', encryptedRecord);
}

export async function permanentlyDeleteDocument(
  uid: string,
  docItem: VaultDocument
): Promise<void> {
  await deleteCachedRecord('documents', docItem.id);
  try {
    await deleteEncryptedFile(docItem.storagePath);
  } catch {
    // Ignore if already removed from Storage
  }
  await deleteCollectionRecord(uid, 'documents', docItem.id);
}

