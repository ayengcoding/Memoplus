export interface PasswordGeneratorOptions {
 length: number;
 uppercase: boolean;
 lowercase: boolean;
 numbers: boolean;
 symbols: boolean;
 excludeAmbiguous: boolean;
}

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const UPPER_NO_AMBIGUOUS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const LOWER_NO_AMBIGUOUS = 'abcdefghijkmnopqrstuvwxyz';
const NUMBERS = '0123456789';
const NUMBERS_NO_AMBIGUOUS = '23456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.<>?/';

/**
 * Generates a cryptographically secure random integer in [0, max) using rejection sampling
 * to avoid modulo bias.
 */
function secureRandomIndex(max: number): number {
 const array = new Uint32Array(1);
 const limit = Math.floor(0x100000000 / max) * max;
 let value: number;
 do {
 crypto.getRandomValues(array);
 value = array[0];
 } while (value >= limit);
 return value % max;
}

export function generateSecurePassword(options: PasswordGeneratorOptions): string {
 const pools: string[] = [];
 if (options.uppercase) {
 pools.push(options.excludeAmbiguous ? UPPER_NO_AMBIGUOUS : UPPER);
 }
 if (options.lowercase) {
 pools.push(options.excludeAmbiguous ? LOWER_NO_AMBIGUOUS : LOWER);
 }
 if (options.numbers) {
 pools.push(options.excludeAmbiguous ? NUMBERS_NO_AMBIGUOUS : NUMBERS);
 }
 if (options.symbols) {
 pools.push(SYMBOLS);
 }

 if (pools.length === 0) {
 pools.push(LOWER);
 }

 const allChars = pools.join('');
 const length = Math.max(4, Math.min(128, options.length));
 const chars: string[] = [];

 // Guarantee at least one character from each selected pool
 for (const pool of pools) {
 if (chars.length < length) {
 chars.push(pool[secureRandomIndex(pool.length)]);
 }
 }

 // Fill the remainder from the combined pool
 while (chars.length < length) {
 chars.push(allChars[secureRandomIndex(allChars.length)]);
 }

 // Fisher-Yates shuffle using CSPRNG
 for (let i = chars.length - 1; i > 0; i--) {
 const j = secureRandomIndex(i + 1);
 [chars[i], chars[j]] = [chars[j], chars[i]];
 }

 return chars.join('');
}


const READABLE_WORDS = [
  'Microwave',
  'Generator',
  'Starlight',
  'Moonbeam',
  'Pineapple',
  'Adventure',
  'Chocolate',
  'Butterfly',
  'Sunflower',
  'Waterfall',
  'Blueberry',
  'Lightning',
  'Dragonfly',
  'Telescope',
  'Sandstone',
  'Avalanche',
  'Evergreen',
  'Fireworks',
  'Honeycomb',
  'Nightfall',
  'ILoveYou',
  'CoffeeTime',
  'DreamBig',
  'StayStrong',
  'Skyline',
  'Horizon',
  'Cinnamon',
  'Espresso',
  'Midnight',
  'Phoenix',
];

const LEET_MAP: Record<string, string> = {
  a: '@',
  A: '@',
  e: '3',
  E: '3',
  i: '!',
  I: '!',
  o: '0',
  O: '0',
  s: '$',
  S: '$',
};

/**
 * Generates a readable, memorable leetspeak password (e.g. M!cr0w@v3, G3n3r@t3)
 * using cryptographically secure random selection.
 */
export function generateReadablePassword(): string {
  const w1 = READABLE_WORDS[secureRandomIndex(READABLE_WORDS.length)];
  const useTwo = w1.length < 9 && secureRandomIndex(2) === 1;
  const w2 = useTwo ? READABLE_WORDS[secureRandomIndex(READABLE_WORDS.length)] : '';
  const base = w1 + w2;

  let out = '';
  for (let i = 0; i < base.length; i++) {
    const ch = base[i];
    if (LEET_MAP[ch] && (i === 0 || secureRandomIndex(10) < 7)) {
      out += LEET_MAP[ch];
    } else {
      out += ch;
    }
  }

  // Ensure at least one number, one symbol, and one uppercase
  if (!/[0-9]/.test(out)) out += String(secureRandomIndex(90) + 10);
  if (!/[^A-Za-z0-9]/.test(out)) out = '!' + out;
  if (!/[A-Z]/.test(out)) out = out.charAt(0).toUpperCase() + out.slice(1);
  return out;
}
