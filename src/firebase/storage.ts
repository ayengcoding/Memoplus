import { ref, uploadBytes, getBytes, deleteObject } from 'firebase/storage';
import { storage } from './config';

function requireStorage() {
  if (!storage) {
    throw new Error('Firebase Storage is not configured.');
  }
  return storage;
}

export async function uploadEncryptedFile(
  uid: string,
  docId: string,
  encryptedBuffer: ArrayBuffer
): Promise<string> {
  const fbStorage = requireStorage();
  const path = `users/${uid}/documents/${docId}.enc`;
  const storageRef = ref(fbStorage, path);
  await uploadBytes(storageRef, new Uint8Array(encryptedBuffer), {
    contentType: 'application/octet-stream',
  });
  return path;
}

export async function downloadEncryptedFile(storagePath: string): Promise<ArrayBuffer> {
  const fbStorage = requireStorage();
  const storageRef = ref(fbStorage, storagePath);
  return getBytes(storageRef);
}

export async function deleteEncryptedFile(storagePath: string): Promise<void> {
  const fbStorage = requireStorage();
  const storageRef = ref(fbStorage, storagePath);
  await deleteObject(storageRef);
}

