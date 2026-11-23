export interface PasswordStrengthResult {
  score: number; // 0 to 4
  label: 'Very Weak' | 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
  color: string;
  entropyBits: number;
  feedback: string[];
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  if (!password) {
    return {
      score: 0,
      label: 'Very Weak',
      color: 'bg-rose-500',
      entropyBits: 0,
      feedback: ['Enter a password'],
    };
  }

  let poolSize = 0;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigits = /[0-9]/.test(password);
  const hasSymbols = /[^a-zA-Z0-9]/.test(password);

  if (hasLower) poolSize += 26;
  if (hasUpper) poolSize += 26;
  if (hasDigits) poolSize += 10;
  if (hasSymbols) poolSize += 32;

  const entropyBits = poolSize > 0 ? Math.round(password.length * Math.log2(poolSize)) : 0;

  const feedback: string[] = [];
  if (password.length < 12) feedback.push('Use at least 12 characters');
  if (!hasUpper) feedback.push('Add uppercase letters');
  if (!hasLower) feedback.push('Add lowercase letters');
  if (!hasDigits) feedback.push('Add numbers');
  if (!hasSymbols) feedback.push('Add special characters');
  if (/(.)\1{2,}/.test(password)) feedback.push('Avoid repeated characters');

  let score = 0;
  if (entropyBits >= 80 && password.length >= 14 && feedback.length <= 1) {
    score = 4;
  } else if (entropyBits >= 60 && password.length >= 12) {
    score = 3;
  } else if (entropyBits >= 45 && password.length >= 8) {
    score = 2;
  } else if (entropyBits >= 28) {
    score = 1;
  }

  const labels: PasswordStrengthResult['label'][] = [
    'Very Weak',
    'Weak',
    'Fair',
    'Strong',
    'Very Strong',
  ];

  const colors = [
    'bg-rose-500',
    'bg-orange-500',
    'bg-amber-500',
    'bg-emerald-500',
    'bg-indigo-500',
  ];

  return {
    score,
    label: labels[score],
    color: colors[score],
    entropyBits,
    feedback,
  };
}

