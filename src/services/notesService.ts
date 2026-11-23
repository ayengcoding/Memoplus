import { decryptJson, encryptJson } from './encryption';
import {
  deleteCollectionRecord,
  fetchCollectionRecords,
  upsertCollectionRecord,
} from '@/firebase/firestore';
import {
  cacheEncryptedRecords,
  deleteCachedRecord,
  enqueueSyncItem,
  getCachedEncryptedRecords,
  putCachedRecord,
} from './indexedDb';
import type { EncryptedNoteRecord, NoteData, VaultNote } from '@/types';

export async function loadEncryptedNotes(uid: string): Promise<EncryptedNoteRecord[]> {
  if (navigator.onLine) {
    try {
      const remote = await fetchCollectionRecords<EncryptedNoteRecord>(uid, 'notes');
      await cacheEncryptedRecords('notes', uid, remote);
      return remote;
    } catch {
      // Fallback to encrypted IndexedDB cache
    }
  }
  return getCachedEncryptedRecords<EncryptedNoteRecord>('notes', uid);
}

export async function decryptNoteRecords(
  records: EncryptedNoteRecord[],
  dek: CryptoKey
): Promise<VaultNote[]> {
  const decrypted: VaultNote[] = [];
  for (const rec of records) {
    try {
      const data = await decryptJson<NoteData>(rec, dek);
      decrypted.push({
        id: rec.id,
        ...data,
        favorite: rec.favorite,
        pinned: rec.pinned,
        archived: rec.archived,
        deletedAt: rec.deletedAt,
        createdAt: rec.createdAt,
        updatedAt: rec.updatedAt,
      });
    } catch {
      // Skip corrupted record
    }
  }
  return decrypted.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt - a.updatedAt;
  });
}

export async function saveVaultNote(
  uid: string,
  dek: CryptoKey,
  note: VaultNote
): Promise<EncryptedNoteRecord> {
  const { id, favorite, pinned, archived, deletedAt, createdAt, updatedAt, ...sensitiveData } =
    note;
  const payload = await encryptJson<NoteData>(sensitiveData, dek);
  const encryptedRecord: EncryptedNoteRecord = {
    id,
    ...payload,
    favorite,
    pinned,
    archived,
    deletedAt,
    createdAt,
    updatedAt,
  };

  await putCachedRecord('notes', uid, encryptedRecord);

  if (navigator.onLine) {
    try {
      await Promise.race([
        upsertCollectionRecord(uid, 'notes', encryptedRecord),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Firestore sync timeout')), 5000)
        ),
      ]);
    } catch {
      await enqueueSyncItem(uid, {
        id: `notes_${id}_${Date.now()}`,
        collection: 'notes',
        docId: id,
        operation: 'set',
        data: encryptedRecord,
        timestamp: Date.now(),
      });
    }
  } else {
    await enqueueSyncItem(uid, {
      id: `notes_${id}_${Date.now()}`,
      collection: 'notes',
      docId: id,
      operation: 'set',
      data: encryptedRecord,
      timestamp: Date.now(),
    });
  }

  return encryptedRecord;
}

export async function permanentlyDeleteNote(uid: string, id: string): Promise<void> {
  await deleteCachedRecord('notes', id);

  if (navigator.onLine) {
    try {
      await deleteCollectionRecord(uid, 'notes', id);
    } catch {
      await enqueueSyncItem(uid, {
        id: `notes_del_${id}_${Date.now()}`,
        collection: 'notes',
        docId: id,
        operation: 'delete',
        timestamp: Date.now(),
      });
    }
  } else {
    await enqueueSyncItem(uid, {
      id: `notes_del_${id}_${Date.now()}`,
      collection: 'notes',
      docId: id,
      operation: 'delete',
      timestamp: Date.now(),
    });
  }
}

