# CORE MEMORY — Zero-Knowledge Password Manager & Private Digital Notepad PWA

Core Memory is a modern, responsive, and security-first Progressive Web Application (PWA) built with **React**, **TypeScript**, **Tailwind CSS**, **Web Crypto API (AES-256-GCM + PBKDF2-SHA256)**, **IndexedDB**, and **Firebase (Authentication, Cloud Firestore, Storage, App Check, Hosting)**.

## Security Architecture

- **Zero-Knowledge Client-Side Encryption**: Sensitive vault credentials, private notes, and uploaded documents are encrypted locally in your browser using **AES-256-GCM** with unique random 96-bit initialization vectors (IVs) before being written to IndexedDB or Cloud Firestore.
- **Two-Tier Key Hierarchy (KEK → DEK)**:
  - On initial vault setup, Core Memory generates a random 256-bit **Data Encryption Key (DEK)**.
  - Your **Master Password** derives a 256-bit **Key Encryption Key (KEK)** using `PBKDF2-HMAC-SHA256` (600,000 iterations) and a random 16-byte salt.
  - The DEK is wrapped (encrypted) with the KEK and stored in `users/{uid}`—never in plaintext.
  - A 256-bit **Recovery Key** is also generated once for emergency recovery.
  - **Important**: Core Memory never sends your Master Password or plaintext DEK to Firebase. If you lose both your Master Password and Recovery Key, your encrypted data cannot be recovered.
- **Service Worker Isolation**: The PWA service worker (`public/sw.js`) caches only the static application shell and never caches Firebase API responses or decrypted vault data.
- **Auto-Lock & Clipboard Protection**: Configurable inactivity auto-lock clears the decrypted DEK and records from memory; clipboard auto-clear overwrites copied secrets after a configurable timeout.

## Quick Start

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure Firebase**:
   Copy `.env.example` to `.env` and fill in your Firebase project credentials (see [FIREBASE_SETUP.md](./FIREBASE_SETUP.md)):
   ```bash
   cp .env.example .env
   ```

3. **Run development server**:
   ```bash
   npm run dev
   ```

4. **Run cryptographic tests & production build**:
   ```bash
   npm test
   npm run build
   ```

