import {
  arrayBufferToBase64,
  base64ToArrayBuffer,
  decryptBytes,
  decryptJson,
  encryptBytes,
  encryptJson,
} from './encryption';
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
  deleteEncryptedFileBlob,
  getCachedEncryptedRecords,
  getEncryptedFileBlob,
  putCachedRecord,
  putEncryptedFileBlob,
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
      const remote = await Promise.race([
        fetchCollectionRecords<EncryptedDocumentRecord>(uid, 'documents'),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Documents fetch timeout')), 5000)
        ),
      ]);
      await cacheEncryptedRecords('documents', uid, remote);
      return remote;
    } catch {
      // Fallback to IndexedDB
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
  tags: string[],
  title?: string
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

  // Always cache encrypted bytes locally in IndexedDB for instant offline access
  await putEncryptedFileBlob(uid, docId, encryptedBuffer);

  let storagePath = `local-idb://${docId}`;
  let inlineEncryptedBase64: string | undefined;

  if (navigator.onLine) {
    try {
      storagePath = await Promise.race([
        uploadEncryptedFile(uid, docId, encryptedBuffer),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Storage upload timeout')), 6000)
        ),
      ]);
    } catch {
      // If Firebase Storage CORS or bucket isn't enabled, store <= 550KB inline (encrypted) in Firestore
      if (encryptedBuffer.byteLength <= 550 * 1024) {
        inlineEncryptedBase64 = arrayBufferToBase64(encryptedBuffer);
      }
    }
  }

  const now = Date.now();
  const docMeta: DocumentData = {
    title: title?.trim() || file.name,
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    category,
    tags,
    fileIv,
    storagePath,
    docType,
    ...(inlineEncryptedBase64 ? { inlineEncryptedBase64 } : {}),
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
  if (navigator.onLine) {
    Promise.race([
      upsertCollectionRecord(uid, 'documents', encryptedRecord),
      new Promise<void>((resolve) => setTimeout(resolve, 5000)),
    ]).catch(() => {});
  }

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
  let encryptedBuffer: ArrayBuffer | undefined;

  if (docItem.inlineEncryptedBase64) {
    encryptedBuffer = base64ToArrayBuffer(docItem.inlineEncryptedBase64);
  } else {
    encryptedBuffer = await getEncryptedFileBlob(docItem.id);
    if (!encryptedBuffer && !docItem.storagePath.startsWith('local-idb://')) {
      encryptedBuffer = await downloadEncryptedFile(docItem.storagePath);
    }
  }

  if (!encryptedBuffer) {
    throw new Error('Encrypted file data not found locally or in cloud storage.');
  }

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
  if (navigator.onLine) {
    Promise.race([
      upsertCollectionRecord(uid, 'documents', encryptedRecord),
      new Promise<void>((resolve) => setTimeout(resolve, 5000)),
    ]).catch(() => {});
  }
}

export async function permanentlyDeleteDocument(
  uid: string,
  docItem: VaultDocument
): Promise<void> {
  await deleteCachedRecord('documents', docItem.id);
  await deleteEncryptedFileBlob(docItem.id).catch(() => {});
  if (!docItem.storagePath.startsWith('local-idb://')) {
    try {
      await deleteEncryptedFile(docItem.storagePath);
    } catch {
      // Ignore if already removed
    }
  }
  await deleteCollectionRecord(uid, 'documents', docItem.id).catch(() => {});
}
