import {
 collection,
 doc,
 getDoc,
 getDocs,
 setDoc,
 deleteDoc,
 query,
 orderBy,
 limit,
} from 'firebase/firestore';
import { db } from './config';
import type {
 ActivityLogEntry,
 CustomCategory,
 EncryptedDocumentRecord,
 EncryptedNoteRecord,
 EncryptedVaultRecord,
 UserProfile,
} from '@/types';

function requireDb() {
 if (!db) {
 throw new Error('Firestore is not configured.');
 }
 return db;
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
 const firestore = requireDb();
 const ref = doc(firestore, 'users', uid);
 const snap = await getDoc(ref);
 return snap.exists() ? (snap.data() as UserProfile) : null;
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
 const firestore = requireDb();
 const ref = doc(firestore, 'users', profile.uid);
 const sanitized = Object.fromEntries(
    Object.entries(profile).filter(([, value]) => value !== undefined)
  );
  await setDoc(ref, sanitized, { merge: true });
}

export async function fetchCollectionRecords<T>(
 uid: string,
 subcollection: 'vault' | 'notes' | 'documents' | 'ids' | 'categories'
): Promise<T[]> {
 const firestore = requireDb();
 const colRef = collection(firestore, 'users', uid, subcollection);
 const snap = await getDocs(colRef);
 return snap.docs.map((d) => d.data() as T);
}

export async function upsertCollectionRecord<T extends { id: string }>(
 uid: string,
 subcollection: 'vault' | 'notes' | 'documents' | 'ids' | 'categories',
 record: T
): Promise<void> {
 const firestore = requireDb();
 const ref = doc(firestore, 'users', uid, subcollection, record.id);
 await setDoc(ref, record);
}

export async function deleteCollectionRecord(
 uid: string,
 subcollection: 'vault' | 'notes' | 'documents' | 'ids' | 'categories',
 recordId: string
): Promise<void> {
 const firestore = requireDb();
 const ref = doc(firestore, 'users', uid, subcollection, recordId);
 await deleteDoc(ref);
}

export async function fetchActivityLogs(uid: string): Promise<ActivityLogEntry[]> {
 const firestore = requireDb();
 const colRef = collection(firestore, 'users', uid, 'activity');
 const q = query(colRef, orderBy('timestamp', 'desc'), limit(50));
 const snap = await getDocs(q);
 return snap.docs.map((d) => d.data() as ActivityLogEntry);
}

export async function recordActivityLog(uid: string, entry: ActivityLogEntry): Promise<void> {
 const firestore = requireDb();
 const ref = doc(firestore, 'users', uid, 'activity', entry.id);
 await setDoc(ref, entry);
}

export type {
 EncryptedVaultRecord,
 EncryptedNoteRecord,
 EncryptedDocumentRecord,
 CustomCategory,
};

