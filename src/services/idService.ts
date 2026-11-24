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
import type { EncryptedIdRecord, IdCardData, VaultIdCard } from '@/types';

export async function loadEncryptedIds(uid: string): Promise<EncryptedIdRecord[]> {
  const local = await getCachedEncryptedRecords<EncryptedIdRecord>('ids', uid);
  if (navigator.onLine) {
    try {
      const remote = await Promise.race([
        fetchCollectionRecords<EncryptedIdRecord>(uid, 'ids'),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('IDs fetch timeout')), 5000)
        ),
      ]);
      const mergedMap = new Map<string, EncryptedIdRecord>();
      for (const rec of remote) mergedMap.set(rec.id, rec);
      for (const rec of local) {
        const existing = mergedMap.get(rec.id);
        if (!existing || rec.updatedAt > existing.updatedAt) {
          mergedMap.set(rec.id, rec);
        }
      }
      const merged = Array.from(mergedMap.values());
      await cacheEncryptedRecords('ids', uid, merged);
      return merged;
    } catch {
      // Fallback to IndexedDB
    }
  }
  return local;
}

export async function decryptIdRecords(
 records: EncryptedIdRecord[],
 dek: CryptoKey
): Promise<VaultIdCard[]> {
 const decrypted: VaultIdCard[] = [];
 for (const rec of records) {
 try {
 const data = await decryptJson<IdCardData>(rec, dek);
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

export async function saveVaultIdCard(
 uid: string,
 dek: CryptoKey,
 idCard: VaultIdCard
): Promise<EncryptedIdRecord> {
 const { id, favorite, deletedAt, createdAt, updatedAt, ...sensitiveData } = idCard;
 const payload = await encryptJson<IdCardData>(sensitiveData, dek);
 const encryptedRecord: EncryptedIdRecord = {
 id,
 ...payload,
 favorite,
 deletedAt,
 createdAt,
 updatedAt,
 };

 await putCachedRecord('ids', uid, encryptedRecord);

 if (navigator.onLine) {
 try {
 await Promise.race([
 upsertCollectionRecord(uid, 'ids', encryptedRecord),
 new Promise<never>((_, reject) =>
 setTimeout(() => reject(new Error('Firestore sync timeout')), 5000)
 ),
 ]);
 } catch {
 await enqueueSyncItem(uid, {
 id: `ids_${id}_${Date.now()}`,
 collection: 'ids',
 docId: id,
 operation: 'set',
 data: encryptedRecord,
 timestamp: Date.now(),
 });
 }
 } else {
 await enqueueSyncItem(uid, {
 id: `ids_${id}_${Date.now()}`,
 collection: 'ids',
 docId: id,
 operation: 'set',
 data: encryptedRecord,
 timestamp: Date.now(),
 });
 }

 return encryptedRecord;
}

export async function permanentlyDeleteIdCard(uid: string, id: string): Promise<void> {
 await deleteCachedRecord('ids', id);

 if (navigator.onLine) {
 try {
 await deleteCollectionRecord(uid, 'ids', id);
 } catch {
 await enqueueSyncItem(uid, {
 id: `ids_del_${id}_${Date.now()}`,
 collection: 'ids',
 docId: id,
 operation: 'delete',
 timestamp: Date.now(),
 });
 }
 } else {
 await enqueueSyncItem(uid, {
 id: `ids_del_${id}_${Date.now()}`,
 collection: 'ids',
 docId: id,
 operation: 'delete',
 timestamp: Date.now(),
 });
 }
}

