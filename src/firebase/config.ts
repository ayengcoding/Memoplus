import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
    getAuth,
    initializeAuth,
    indexedDBLocalPersistence,
    browserLocalPersistence,
    type Auth,
} from 'firebase/auth';
import { initializeFirestore, getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';

const firebaseConfig = {
 apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
 authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
 projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
 storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
 messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
 appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const isFirebaseConfigured = Boolean(
 firebaseConfig.apiKey &&
 firebaseConfig.authDomain &&
 firebaseConfig.projectId &&
 firebaseConfig.appId &&
 !firebaseConfig.apiKey.includes('your_api_key')
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;

if (isFirebaseConfigured) {
 app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
 try {
    auth = initializeAuth(app, {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence],
    });
  } catch {
    auth = getAuth(app);
  }
 try {
    db = initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true,
    });
  } catch {
    db = getFirestore(app);
  }
 storage = getStorage(app);

 const appCheckKey = import.meta.env.VITE_FIREBASE_APP_CHECK_SITE_KEY as string | undefined;
 if (appCheckKey && typeof window !== 'undefined') {
 initializeAppCheck(app, {
 provider: new ReCaptchaV3Provider(appCheckKey),
 isTokenAutoRefreshEnabled: true,
 });
 }
}

export { app, auth, db, storage };

