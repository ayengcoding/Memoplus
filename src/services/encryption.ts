import type { EncryptedPayload, UserVaultKeyConfig } from '@/types';

export const ENCRYPTION_VERSION = 1;
export const PBKDF2_ITERATIONS = 600_000;
const VERIFIER_TEXT = 'CORE_MEMORY_VAULT_VERIFIER_V1';

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function arrayBufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export function generateRandomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

export function generateSalt(): string {
  return arrayBufferToBase64(generateRandomBytes(16));
}

export function generateIV(): Uint8Array {
  return generateRandomBytes(12);
}

/**
 * Generates a 256-bit AES-GCM Data Encryption Key (DEK) for the user's vault.
 */
export async function generateVaultDEK(): Promise<CryptoKey> {
  return globalThis.crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true, // extractable so it can be wrapped by KEK and Recovery Key
    ['encrypt', 'decrypt']
  );
}

/**
 * Generates a human-readable 256-bit Recovery Key formatted in 4-character hex groups.
 */
export function generateRecoveryKey(): string {
  const bytes = generateRandomBytes(32);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0').toUpperCase()).join('');
  return hex.match(/.{1,4}/g)?.join('-') ?? hex;
}

/**
 * Derives a 256-bit AES-GCM Key Encryption Key (KEK) from the user's Master Password
 * using PBKDF2-HMAC-SHA256 with 600,000 iterations.
 */
export async function deriveKeyFromPassword(
  password: string,
  saltBase64: string,
  iterations: number = PBKDF2_ITERATIONS
): Promise<CryptoKey> {
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    textEncoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return globalThis.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: base64ToArrayBuffer(saltBase64),
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Derives a 256-bit AES-GCM key from a Recovery Key using PBKDF2-HMAC-SHA256.
 */
export async function deriveKeyFromRecoveryKey(
  recoveryKey: string,
  saltBase64: string
): Promise<CryptoKey> {
  const normalized = recoveryKey.replace(/[^a-fA-F0-9]/g, '').toUpperCase();
  if (normalized.length !== 64) {
    throw new Error('Invalid recovery key format. Expected 64 hexadecimal characters.');
  }
  return deriveKeyFromPassword(normalized, saltBase64, 100_000);
}

/**
 * Encrypts (wraps) the Vault DEK using a Key Encryption Key (KEK or Recovery Key).
 */
export async function wrapVaultKey(
  dek: CryptoKey,
  wrappingKey: CryptoKey
): Promise<EncryptedPayload> {
  const rawDek = await globalThis.crypto.subtle.exportKey('raw', dek);
  const iv = generateIV();
  const ciphertext = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as Uint8Array<ArrayBuffer> },
    wrappingKey,
    rawDek
  );

  return {
    ciphertext: arrayBufferToBase64(ciphertext),
    iv: arrayBufferToBase64(iv),
    encryptionVersion: ENCRYPTION_VERSION,
  };
}

/**
 * Decrypts (unwraps) the Vault DEK using the KEK or Recovery Key.
 */
export async function unwrapVaultKey(
  wrapped: EncryptedPayload,
  wrappingKey: CryptoKey
): Promise<CryptoKey> {
  const rawDek = await globalThis.crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: new Uint8Array(base64ToArrayBuffer(wrapped.iv)),
    },
    wrappingKey,
    base64ToArrayBuffer(wrapped.ciphertext)
  );

  return globalThis.crypto.subtle.importKey(
    'raw',
    rawDek,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypts any JSON-serializable object using the Vault DEK (AES-256-GCM).
 */
export async function encryptJson<T>(data: T, dek: CryptoKey): Promise<EncryptedPayload> {
  const iv = generateIV();
  const encoded = textEncoder.encode(JSON.stringify(data));
  const ciphertext = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as Uint8Array<ArrayBuffer> },
    dek,
    encoded
  );

  return {
    ciphertext: arrayBufferToBase64(ciphertext),
    iv: arrayBufferToBase64(iv),
    encryptionVersion: ENCRYPTION_VERSION,
  };
}

/**
 * Decrypts an EncryptedPayload back into a typed object using the Vault DEK.
 */
export async function decryptJson<T>(payload: EncryptedPayload, dek: CryptoKey): Promise<T> {
  const decrypted = await globalThis.crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: new Uint8Array(base64ToArrayBuffer(payload.iv)),
    },
    dek,
    base64ToArrayBuffer(payload.ciphertext)
  );

  return JSON.parse(textDecoder.decode(decrypted)) as T;
}

/**
 * Encrypts binary file bytes using AES-256-GCM.
 */
export async function encryptBytes(
  buffer: ArrayBuffer,
  dek: CryptoKey
): Promise<{ encryptedBuffer: ArrayBuffer; iv: string }> {
  const iv = generateIV();
  const encryptedBuffer = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as Uint8Array<ArrayBuffer> },
    dek,
    buffer
  );

  return {
    encryptedBuffer,
    iv: arrayBufferToBase64(iv),
  };
}

/**
 * Decrypts binary file bytes using AES-256-GCM.
 */
export async function decryptBytes(
  encryptedBuffer: ArrayBuffer,
  ivBase64: string,
  dek: CryptoKey
): Promise<ArrayBuffer> {
  return globalThis.crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: new Uint8Array(base64ToArrayBuffer(ivBase64)),
    },
    dek,
    encryptedBuffer
  );
}

/**
 * Creates a complete zero-knowledge vault key configuration for a new Master Password.
 * Returns both the public config (safe for Firestore) and the Recovery Key (shown once to user).
 */
export async function createVaultKeySetup(masterPassword: string): Promise<{
  config: UserVaultKeyConfig;
  dek: CryptoKey;
  recoveryKey: string;
}> {
  const salt = generateSalt();
  const dek = await generateVaultDEK();
  const kek = await deriveKeyFromPassword(masterPassword, salt, PBKDF2_ITERATIONS);
  const recoveryKey = generateRecoveryKey();
  const recoveryKek = await deriveKeyFromRecoveryKey(recoveryKey, salt);

  const wrappedVaultKey = await wrapVaultKey(dek, kek);
  const recoveryKeyWrappedVaultKey = await wrapVaultKey(dek, recoveryKek);
  const verifier = await encryptJson({ check: VERIFIER_TEXT }, dek);

  const now = Date.now();
  return {
    config: {
      kdf: 'PBKDF2-SHA256',
      iterations: PBKDF2_ITERATIONS,
      salt,
      wrappedVaultKey,
      recoveryKeyWrappedVaultKey,
      verifier,
      keyVersion: ENCRYPTION_VERSION,
      createdAt: now,
      updatedAt: now,
    },
    dek,
    recoveryKey,
  };
}

/**
 * Unlocks the Vault DEK using the Master Password and verifies integrity.
 */
export async function unlockVaultWithPassword(
  masterPassword: string,
  config: UserVaultKeyConfig
): Promise<CryptoKey> {
  const kek = await deriveKeyFromPassword(masterPassword, config.salt, config.iterations);
  const dek = await unwrapVaultKey(config.wrappedVaultKey, kek);
  const verified = await decryptJson<{ check: string }>(config.verifier, dek);
  if (verified.check !== VERIFIER_TEXT) {
    throw new Error('Vault key verification failed.');
  }
  return dek;
}

/**
 * Unlocks the Vault DEK using the Recovery Key and verifies integrity.
 */
export async function unlockVaultWithRecoveryKey(
  recoveryKey: string,
  config: UserVaultKeyConfig
): Promise<CryptoKey> {
  if (!config.recoveryKeyWrappedVaultKey) {
    throw new Error('No recovery key is configured for this vault.');
  }
  const recoveryKek = await deriveKeyFromRecoveryKey(recoveryKey, config.salt);
  const dek = await unwrapVaultKey(config.recoveryKeyWrappedVaultKey, recoveryKek);
  const verified = await decryptJson<{ check: string }>(config.verifier, dek);
  if (verified.check !== VERIFIER_TEXT) {
    throw new Error('Recovery key verification failed.');
  }
  return dek;
}

/**
 * Re-wraps the existing DEK with a new Master Password without re-encrypting vault items.
 */
export async function rewrapVaultKeyWithNewPassword(
  dek: CryptoKey,
  newMasterPassword: string,
  existingConfig: UserVaultKeyConfig
): Promise<UserVaultKeyConfig> {
  const newSalt = generateSalt();
  const newKek = await deriveKeyFromPassword(newMasterPassword, newSalt, PBKDF2_ITERATIONS);
  const wrappedVaultKey = await wrapVaultKey(dek, newKek);

  // If recovery key exists, we keep existing recoveryKeyWrappedVaultKey ONLY if salt didn't change,
  // OR better: generate a fresh recovery key or keep salt? Since recoveryKek uses config.salt,
  // we should generate a new recovery key if salt changes, OR keep the recovery key salt separate.
  // Actually, keeping salt separate or generating a new recovery key is great; let's preserve
  // recovery by generating a fresh recovery key if needed, or even simpler: re-derive? We don't have
  // the old recovery key in memory. So we keep the old salt for recovery or return a new recovery key!
  // Let's keep `salt` for KEK and `recoverySalt`? Even cleaner: let's return `{ config, newRecoveryKey }`
  // or keep `salt` unchanged for recovery? No, changing salt on password change is best practice;
  // we can prompt the user with a fresh Recovery Key when changing Master Password!
  const newRecoveryKey = generateRecoveryKey();
  const newRecoveryKek = await deriveKeyFromRecoveryKey(newRecoveryKey, newSalt);
  const recoveryKeyWrappedVaultKey = await wrapVaultKey(dek, newRecoveryKek);

  return {
    ...existingConfig,
    salt: newSalt,
    iterations: PBKDF2_ITERATIONS,
    wrappedVaultKey,
    recoveryKeyWrappedVaultKey,
    updatedAt: Date.now(),
  };
}

