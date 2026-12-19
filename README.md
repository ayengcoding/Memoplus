# Memo+ (Core Memory) — Zero-Knowledge Password Manager & Private Notepad

**Memo+** is a security-first, zero-knowledge password manager and private digital notepad built with **AES-256-GCM** client-side encryption, **PBKDF2-SHA256** key derivation, and offline-first storage.

🌐 **Documentation & Overview:** [https://memoplus.ayengcoding.com/](https://memoplus.ayengcoding.com/)

---

## ✨ Key Features

- **Zero-Knowledge Client-Side Encryption:** Sensitive vault credentials, private notes, and documents are encrypted locally using **AES-256-GCM** with unique 96-bit IVs before storage.
- **Two-Tier Key Hierarchy (KEK → DEK):** A random 256-bit Data Encryption Key (DEK) is wrapped by a 256-bit Key Encryption Key (KEK) derived from your Master Password (`PBKDF2-HMAC-SHA256`, 600,000 iterations).
- **Emergency Recovery Key:** A 256-bit Recovery Key is generated once during setup for emergency vault recovery.
- **Auto-Lock & Clipboard Protection:** Configurable inactivity auto-lock clears decrypted keys from memory, and clipboard auto-clear overwrites copied secrets.
- **Offline-First & Private:** Service worker caches only the static app shell — never decrypted vault data.

---

## 📄 Documentation

This repository holds documentation and public pages only (the app's source code is private):

- [Documentation Portal](https://memoplus.ayengcoding.com/)
- [Support & Issues](https://github.com/ayengcoding/Memoplus/issues)
