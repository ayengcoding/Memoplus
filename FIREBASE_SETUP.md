# Firebase Configuration & Deployment Guide

Follow these steps to connect **Core Memory** to your own Firebase project:

## 1. Create a Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project** and follow the setup wizard.
3. In **Project Settings → General → Your apps**, register a **Web App** (`</>`).
4. Copy the `firebaseConfig` values into your local `.env` file (based on `.env.example`).

## 2. Enable Authentication Providers
1. Open **Build → Authentication → Sign-in method**.
2. Enable **Email/Password**.
3. Enable **Google** (select a project support email).

## 3. Enable Cloud Firestore & Deploy Security Rules
1. Open **Build → Firestore Database → Create database** (Production mode).
2. Deploy the included `firestore.rules`:
   ```bash
   firebase deploy --only firestore:rules
   ```
   These rules enforce strict owner-only access (`request.auth.uid == userId`) and validate that vault, note, and document records contain `ciphertext`, `iv`, and `encryptionVersion`.

## 4. Enable Firebase Storage (for Secure Documents)
1. Open **Build → Storage → Get started**.
2. Deploy `storage.rules`:
   ```bash
   firebase deploy --only storage
   ```

## 5. Optional: Enable Firebase App Check
1. Open **Build → App Check** and register your Web App with **reCAPTCHA v3**.
2. Paste the reCAPTCHA v3 Site Key into `VITE_FIREBASE_APP_CHECK_SITE_KEY` in `.env`.

## 6. Deploy to Firebase Hosting
```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # Select existing project, public dir: dist, SPA rewrite: Yes
npm run build
firebase deploy
```

