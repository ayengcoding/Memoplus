import { describe, expect, it } from 'vitest';
import {
  createVaultKeySetup,
  decryptBytes,
  decryptJson,
  encryptBytes,
  encryptJson,
  rewrapVaultKeyWithNewPassword,
  unlockVaultWithPassword,
  unlockVaultWithRecoveryKey,
} from '../encryption';
import { generateSecurePassword } from '@/utils/passwordGenerator';
import { evaluatePasswordStrength } from '@/utils/passwordStrength';

describe('Core Memory Zero-Knowledge Cryptography', () => {
  it('creates vault key setup, unlocks with master password, and rejects wrong password', async () => {
    const master = 'CorrectHorseBatteryStaple!2026';
    const { config, dek, recoveryKey } = await createVaultKeySetup(master);

    expect(config.kdf).toBe('PBKDF2-SHA256');
    expect(config.iterations).toBe(600_000);
    expect(recoveryKey.replace(/-/g, '')).toHaveLength(64);

    // Unlock with correct master password
    const unlockedDek = await unlockVaultWithPassword(master, config);
    const sample = { title: 'GitHub', username: 'dev@corememory.app', password: 's3cr3t-value' };
    const encrypted = await encryptJson(sample, dek);

    expect(encrypted.ciphertext).not.toContain('s3cr3t-value');
    expect(encrypted.iv).toBeTruthy();

    const decrypted = await decryptJson<typeof sample>(encrypted, unlockedDek);
    expect(decrypted).toEqual(sample);

    // Reject wrong password
    await expect(unlockVaultWithPassword('WrongPassword123', config)).rejects.toThrow();
  }, 15000);

  it('unlocks vault with recovery key and supports master password rotation', async () => {
    const oldMaster = 'InitialMasterPass#99';
    const newMaster = 'RotatedMasterPass#2026';
    const { config, dek, recoveryKey } = await createVaultKeySetup(oldMaster);

    const payload = await encryptJson({ note: 'Top secret recovery note' }, dek);

    // Unlock via recovery key
    const recoveredDek = await unlockVaultWithRecoveryKey(recoveryKey, config);
    const decrypted = await decryptJson<{ note: string }>(payload, recoveredDek);
    expect(decrypted.note).toBe('Top secret recovery note');

    // Rotate master password without re-encrypting vault data
    const rotatedConfig = await rewrapVaultKeyWithNewPassword(recoveredDek, newMaster, config);
    const unlockedNew = await unlockVaultWithPassword(newMaster, rotatedConfig);
    const decryptedAfterRotation = await decryptJson<{ note: string }>(payload, unlockedNew);
    expect(decryptedAfterRotation.note).toBe('Top secret recovery note');
  }, 15000);

  it('encrypts and decrypts binary file buffers', async () => {
    const { dek } = await createVaultKeySetup('BinaryTestMaster!2026');
    const original = new TextEncoder().encode('Confidential PDF binary stream').buffer;
    const { encryptedBuffer, iv } = await encryptBytes(original, dek);
    const decrypted = await decryptBytes(encryptedBuffer, iv, dek);
    expect(new TextDecoder().decode(decrypted)).toBe('Confidential PDF binary stream');
  }, 15000);

  it('generates cryptographically strong passwords matching constraints', () => {
    const pw = generateSecurePassword({
      length: 24,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
      excludeAmbiguous: true,
    });
    expect(pw).toHaveLength(24);
    expect(evaluatePasswordStrength(pw).score).toBeGreaterThanOrEqual(3);
  });
});

