import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  CustomCategory,
  EncryptedDocumentRecord,
  EncryptedIdRecord,
  EncryptedNoteRecord,
  EncryptedVaultRecord,
  SyncQueueItem,
  UserProfile,
} from '@/types';

interface CoreMemoryDB extends DBSchema {
  vault: {
    key: string;
    value: EncryptedVaultRecord & { uid: string };
    indexes: { 'by-uid': string };
  };
  notes: {
    key: string;
    value: EncryptedNoteRecord & { uid: string };
    indexes: { 'by-uid': string };
  };
  documents: {
    key: string;
    value: EncryptedDocumentRecord & { uid: string };
    indexes: { 'by-uid': string };
  };
  ids: {
    key: string;
    value: EncryptedIdRecord & { uid: string };
    indexes: { 'by-uid': string };
  };
  categories: {
    key: string;
    value: CustomCategory & { uid: string };
    indexes: { 'by-uid': string };
  };
  profiles: {
    key: string;
    value: UserProfile;
  };
  syncQueue: {
    key: string;
    value: SyncQueueItem & { uid: string };
    indexes: { 'by-uid': string };
  };
  fileBlobs: {
    key: string;
    value: { id: string; uid: string; buffer: ArrayBuffer };
    indexes: { 'by-uid': string };
  };
}

const DB_NAME = 'core-memory-encrypted-db';
const DB_VERSION = 3;

let dbPromise: Promise<IDBPDatabase<CoreMemoryDB>> | null = null;

function getDB(): Promise<IDBPDatabase<CoreMemoryDB>> {
  if (!dbPromise) {
    dbPromise = openDB<CoreMemoryDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('vault')) {
          const store = db.createObjectStore('vault', { keyPath: 'id' });
          store.createIndex('by-uid', 'uid');
        }
        if (!db.objectStoreNames.contains('notes')) {
          const store = db.createObjectStore('notes', { keyPath: 'id' });
          store.createIndex('by-uid', 'uid');
        }
        if (!db.objectStoreNames.contains('documents')) {
          const store = db.createObjectStore('documents', { keyPath: 'id' });
          store.createIndex('by-uid', 'uid');
        }
        if (!db.objectStoreNames.contains('ids')) {
          const store = db.createObjectStore('ids', { keyPath: 'id' });
          store.createIndex('by-uid', 'uid');
        }
        if (!db.objectStoreNames.contains('categories')) {
          const store = db.createObjectStore('categories', { keyPath: 'id' });
          store.createIndex('by-uid', 'uid');
        }
        if (!db.objectStoreNames.contains('profiles')) {
          db.createObjectStore('profiles', { keyPath: 'uid' });
        }
        if (!db.objectStoreNames.contains('syncQueue')) {
          const store = db.createObjectStore('syncQueue', { keyPath: 'id' });
          store.createIndex('by-uid', 'uid');
        }
        if (!db.objectStoreNames.contains('fileBlobs')) {
          const store = db.createObjectStore('fileBlobs', { keyPath: 'id' });
          store.createIndex('by-uid', 'uid');
        }
      },
    });
  }
  return dbPromise;
}

export async function cacheUserProfile(profile: UserProfile): Promise<void> {
  const db = await getDB();
  await db.put('profiles', profile);
}

export async function getCachedUserProfile(uid: string): Promise<UserProfile | undefined> {
  const db = await getDB();
  return db.get('profiles', uid);
}

export async function cacheEncryptedRecords<
  T extends
    | EncryptedVaultRecord
    | EncryptedNoteRecord
    | EncryptedDocumentRecord
    | EncryptedIdRecord
    | CustomCategory
>(
  storeName: 'vault' | 'notes' | 'documents' | 'ids' | 'categories',
  uid: string,
  records: T[]
): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(storeName, 'readwrite');
  const index = tx.store.index('by-uid');
  const existingKeys = await index.getAllKeys(uid);
  for (const key of existingKeys) {
    await tx.store.delete(key);
  }
  for (const record of records) {
    await tx.store.put({ ...record, uid } as never);
  }
  await tx.done;
}

export async function getCachedEncryptedRecords<T>(
  storeName: 'vault' | 'notes' | 'documents' | 'ids' | 'categories',
  uid: string
): Promise<T[]> {
  const db = await getDB();
  const records = await db.getAllFromIndex(storeName, 'by-uid', uid);
  return records as unknown as T[];
}

export async function putCachedRecord<T extends { id: string }>(
  storeName: 'vault' | 'notes' | 'documents' | 'ids' | 'categories',
  uid: string,
  record: T
): Promise<void> {
  const db = await getDB();
  await db.put(storeName, { ...record, uid } as never);
}

export async function deleteCachedRecord(
  storeName: 'vault' | 'notes' | 'documents' | 'ids' | 'categories',
  id: string
): Promise<void> {
  const db = await getDB();
  await db.delete(storeName, id);
}

export async function enqueueSyncItem(uid: string, item: SyncQueueItem): Promise<void> {
  const db = await getDB();
  await db.put('syncQueue', { ...item, uid });
}

export async function getSyncQueue(uid: string): Promise<(SyncQueueItem & { uid: string })[]> {
  const db = await getDB();
  return db.getAllFromIndex('syncQueue', 'by-uid', uid);
}

export async function removeSyncItem(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('syncQueue', id);
}

export async function putEncryptedFileBlob(
  uid: string,
  id: string,
  buffer: ArrayBuffer
): Promise<void> {
  const db = await getDB();
  await db.put('fileBlobs', { id, uid, buffer });
}

export async function getEncryptedFileBlob(id: string): Promise<ArrayBuffer | undefined> {
  const db = await getDB();
  const row = await db.get('fileBlobs', id);
  return row?.buffer;
}

export async function deleteEncryptedFileBlob(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('fileBlobs', id);
}

export async function clearUserLocalCache(uid: string): Promise<void> {
  const db = await getDB();
  const stores: ('vault' | 'notes' | 'documents' | 'categories' | 'syncQueue')[] = [
    'vault',
    'notes',
    'documents',
    'categories',
    'syncQueue',
  ];
  for (const storeName of stores) {
    const tx = db.transaction(storeName, 'readwrite');
    const keys = await tx.store.index('by-uid').getAllKeys(uid);
    for (const key of keys) {
      await tx.store.delete(key);
    }
    await tx.done;
  }
  await db.delete('profiles', uid);
}

