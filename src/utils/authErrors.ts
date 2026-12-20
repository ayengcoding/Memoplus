export function formatAuthError(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const code = raw.toLowerCase();

  if (
    code.includes('auth/invalid-credential') ||
    code.includes('auth/wrong-password') ||
    code.includes('auth/user-not-found') ||
    code.includes('auth/invalid-login-credentials')
  ) {
    return 'Incorrect email or password.';
  }
  if (code.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists.';
  }
  if (code.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (code.includes('auth/weak-password')) {
    return 'Password is too weak. Please use at least 8 characters.';
  }
  if (code.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a few minutes and try again.';
  }
  if (code.includes('auth/network-request-failed')) {
    return 'Network error. Please check your internet connection.';
  }
  if (code.includes('auth/user-disabled')) {
    return 'This account has been disabled.';
  }
  if (code.includes('auth/popup-closed-by-user') || code.includes('cancel')) {
    return 'Sign-in was cancelled.';
  }

  return fallback;
}
