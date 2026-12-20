import { Capacitor } from '@capacitor/core';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';

const ENABLED_KEY = (uid: string) => `memo_bio_enabled_${uid}`;
const SECRET_KEY = (uid: string) => `memo_bio_secret_${uid}`;

export async function isBiometricAvailable(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) return false;
    try {
        const info = await BiometricAuth.checkBiometry();
        return info.isAvailable;
    } catch {
        return false;
    }
}

export async function authenticateBiometric(reason = 'Unlock your Memo+ vault'): Promise<boolean> {
    try {
        await BiometricAuth.authenticate({
            reason,
            cancelTitle: 'Use Master Password',
            allowDeviceCredential: true,
        });
        return true;
    } catch {
        return false;
    }
}

export function isBiometricEnabled(uid: string): boolean {
    return localStorage.getItem(ENABLED_KEY(uid)) === '1' && Boolean(localStorage.getItem(SECRET_KEY(uid)));
}

export function saveBiometricSecret(uid: string, masterPassword: string): void {
    localStorage.setItem(ENABLED_KEY(uid), '1');
    localStorage.setItem(SECRET_KEY(uid), masterPassword);
}

export function clearBiometricSecret(uid: string): void {
    localStorage.removeItem(ENABLED_KEY(uid));
    localStorage.removeItem(SECRET_KEY(uid));
}

export function getBiometricSecret(uid: string): string | null {
    return localStorage.getItem(SECRET_KEY(uid));
}
