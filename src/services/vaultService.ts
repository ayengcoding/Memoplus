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
import type { CredentialData, EncryptedVaultRecord, VaultCredential } from '@/types';

export async function loadEncryptedVault(uid: string): Promise<EncryptedVaultRecord[]> {
  if (navigator.onLine) {
    try {
      const remote = await fetchCollectionRecords<EncryptedVaultRecord>(uid, 'vault');
      await cacheEncryptedRecords('vault', uid, remote);
      return remote;
    } catch {
      // Fallback to encrypted IndexedDB cache
    }
  }
  return getCachedEncryptedRecords<EncryptedVaultRecord>('vault', uid);
}

export async function decryptVaultRecords(
  records: EncryptedVaultRecord[],
  dek: CryptoKey
): Promise<VaultCredential[]> {
  const decrypted: VaultCredential[] = [];
  for (const rec of records) {
    try {
      const data = await decryptJson<CredentialData>(rec, dek);
      decrypted.push({
        id: rec.id,
        ...data,
        favorite: rec.favorite,
        deletedAt: rec.deletedAt,
        createdAt: rec.createdAt,
        updatedAt: rec.updatedAt,
      });
    } catch {
      // Skip corrupted or mismatched-key record without crashing the vault
    }
  }
  return decrypted.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveVaultCredential(
  uid: string,
  dek: CryptoKey,
  credential: VaultCredential
): Promise<EncryptedVaultRecord> {
  const { id, favorite, deletedAt, createdAt, updatedAt, ...sensitiveData } = credential;
  const payload = await encryptJson<CredentialData>(sensitiveData, dek);
  const encryptedRecord: EncryptedVaultRecord = {
    id,
    ...payload,
    favorite,
    deletedAt,
    createdAt,
    updatedAt,
  };

  await putCachedRecord('vault', uid, encryptedRecord);

  if (navigator.onLine) {
    try {
      await Promise.race([
        upsertCollectionRecord(uid, 'vault', encryptedRecord),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Firestore sync timeout')), 5000)
        ),
      ]);
    } catch {
      await enqueueSyncItem(uid, {
        id: `vault_${id}_${Date.now()}`,
        collection: 'vault',
        docId: id,
        operation: 'set',
        data: encryptedRecord,
        timestamp: Date.now(),
      });
    }
  } else {
    await enqueueSyncItem(uid, {
      id: `vault_${id}_${Date.now()}`,
      collection: 'vault',
      docId: id,
      operation: 'set',
      data: encryptedRecord,
      timestamp: Date.now(),
    });
  }

  return encryptedRecord;
}

export async function permanentlyDeleteCredential(uid: string, id: string): Promise<void> {
  await deleteCachedRecord('vault', id);

  if (navigator.onLine) {
    try {
      await deleteCollectionRecord(uid, 'vault', id);
    } catch {
      await enqueueSyncItem(uid, {
        id: `vault_del_${id}_${Date.now()}`,
        collection: 'vault',
        docId: id,
        operation: 'delete',
        timestamp: Date.now(),
      });
    }
  } else {
    await enqueueSyncItem(uid, {
      id: `vault_del_${id}_${Date.now()}`,
      collection: 'vault',
      docId: id,
      operation: 'delete',
      timestamp: Date.now(),
    });
  }
}

