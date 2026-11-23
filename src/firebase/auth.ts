import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  updatePassword,
  GoogleAuthProvider,
  signInWithPopup,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  browserLocalPersistence,
  setPersistence,
  type User,
} from 'firebase/auth';
import { auth } from './config';

function requireAuth() {
  if (!auth) {
    throw new Error(
      'Firebase is not configured. Add your Firebase credentials to .env (see .env.example).'
    );
  }
  return auth;
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  const firebaseAuth = requireAuth();
  await setPersistence(firebaseAuth, browserLocalPersistence);
  const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password);
  if (displayName.trim()) {
    await updateProfile(credential.user, { displayName: displayName.trim() });
  }
  await sendEmailVerification(credential.user);
  return credential.user;
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const firebaseAuth = requireAuth();
  await setPersistence(firebaseAuth, browserLocalPersistence);
  const credential = await signInWithEmailAndPassword(firebaseAuth, email, password);
  return credential.user;
}

export async function loginWithGoogle(): Promise<User> {
  const firebaseAuth = requireAuth();
  await setPersistence(firebaseAuth, browserLocalPersistence);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(firebaseAuth, provider);
  return result.user;
}

export async function logoutUser(): Promise<void> {
  const firebaseAuth = requireAuth();
  await signOut(firebaseAuth);
}

export async function resetUserPassword(email: string): Promise<void> {
  const firebaseAuth = requireAuth();
  await sendPasswordResetEmail(firebaseAuth, email);
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function updateUserDisplayName(user: User, displayName: string): Promise<void> {
  await updateProfile(user, { displayName: displayName.trim() });
}

export async function reauthenticateUser(user: User, currentPassword?: string): Promise<void> {
  const isGoogleUser = user.providerData.some((p) => p.providerId === 'google.com');
  if (isGoogleUser && !currentPassword) {
    const provider = new GoogleAuthProvider();
    await reauthenticateWithPopup(user, provider);
    return;
  }
  if (!user.email || !currentPassword) {
    throw new Error('Current password is required to re-authenticate.');
  }
  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
}

export async function changeAccountPassword(
  user: User,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  await reauthenticateUser(user, currentPassword);
  await updatePassword(user, newPassword);
}

