export type ThemeMode = 'light' | 'dark';

export type CardPatternStyle =
  | 'waves'
  | 'mesh'
  | 'dots'
  | 'diagonal'
  | 'rings'
  | 'bubbles'
  | 'triangles'
  | 'hexagon'
  | 'topo'
  | 'sparkles'
  | 'none';

export const CARD_PATTERNS: { id: CardPatternStyle; label: string }[] = [
  { id: 'waves', label: 'Waves' },
  { id: 'mesh', label: 'Mesh' },
  { id: 'dots', label: 'Dots' },
  { id: 'diagonal', label: 'Stripes' },
  { id: 'rings', label: 'Rings' },
  { id: 'bubbles', label: 'Bubbles' },
  { id: 'triangles', label: 'Prism' },
  { id: 'hexagon', label: 'Hex' },
  { id: 'topo', label: 'Contour' },
  { id: 'sparkles', label: 'Stars' },
  { id: 'none', label: 'Plain' },
];

export interface EncryptedPayload {
 ciphertext: string; // Base64
 iv: string; // Base64 (96-bit / 12 bytes)
 encryptionVersion: number;
}

export const DEFAULT_CATEGORIES = [
 'Social Media',
 'Email Accounts',
 'Banking',
 'Work',
 'Education',
 'Entertainment',
 'Shopping',
 'Gaming',
 'Development',
 'Other',
] as const;

export interface CredentialData {
 title: string;
 url: string;
 username: string;
 password: string;
 category: string;
 notes: string;
 tags: string[];
 expiresAt?: number | null;
  accentColor?: string;
  cardPattern?: CardPatternStyle;
  socialIcon?: string;
}

export interface VaultCredential extends CredentialData {
 id: string;
 favorite: boolean;
 deletedAt: number | null;
 createdAt: number;
 updatedAt: number;
}

export interface EncryptedVaultRecord extends EncryptedPayload {
 id: string;
 favorite: boolean;
 deletedAt: number | null;
 createdAt: number;
 updatedAt: number;
}

export interface NoteData {
 title: string;
 content: string; // Sanitized HTML
 category: string;
 tags: string[];
 bgColor?: string;
}

export interface VaultNote extends NoteData {
 id: string;
 favorite: boolean;
 pinned: boolean;
 archived: boolean;
 deletedAt: number | null;
 createdAt: number;
 updatedAt: number;
}

export interface EncryptedNoteRecord extends EncryptedPayload {
 id: string;
 favorite: boolean;
 pinned: boolean;
 archived: boolean;
 deletedAt: number | null;
 createdAt: number;
 updatedAt: number;
}

export type SupportedDocType = 'pdf' | 'txt' | 'docx' | 'image';

export interface DocumentData {
 title?: string;
 name: string;
 mimeType: string;
 size: number;
 category: string;
 tags: string[];
 fileIv: string; // Base64 IV used to encrypt the file binary
 storagePath: string;
 docType: SupportedDocType;
 inlineEncryptedBase64?: string;
  accentColor?: string;
}

export interface VaultDocument extends DocumentData {
 id: string;
 favorite: boolean;
 deletedAt: number | null;
 createdAt: number;
 updatedAt: number;
}

export interface EncryptedDocumentRecord extends EncryptedPayload {
 id: string;
 favorite: boolean;
 deletedAt: number | null;
 createdAt: number;
 updatedAt: number;
}

export interface CustomCategory {
 id: string;
 name: string;
 color: string;
 createdAt: number;
}

export interface ActivityLogEntry {
 id: string;
 action:
 | 'login'
 | 'logout'
 | 'vault_unlock'
 | 'vault_lock'
 | 'credential_create'
 | 'credential_update'
 | 'credential_delete'
 | 'note_create'
 | 'note_update'
 | 'note_delete'
 | 'document_upload'
 | 'document_download'
 | 'document_delete'
 | 'master_password_change'
 | 'vault_export'
 | 'vault_import';
 details: string;
 userAgent: string;
 timestamp: number;
}

export interface UserVaultKeyConfig {
 kdf: 'PBKDF2-SHA256';
 iterations: number;
 salt: string; // Base64
 wrappedVaultKey: EncryptedPayload;
 recoveryKeyWrappedVaultKey?: EncryptedPayload;
 verifier: EncryptedPayload;
 keyVersion: number;
 createdAt: number;
 updatedAt: number;
}

export interface UserSettings {
 autoLockMinutes: number; // 0 = never, default 5
 clipboardClearSeconds: number; // 0 = never, default 30
 theme: ThemeMode;
 biometricEnabled: boolean;
}

export interface UserProfile {
 uid: string;
 email: string;
 displayName: string;
 photoURL?: string;
 emailVerified: boolean;
 settings: UserSettings;
 vaultKeyConfig?: UserVaultKeyConfig;
 createdAt: number;
 updatedAt: number;
}

export type SyncQueueItem = {
 id: string;
 collection: 'vault' | 'notes' | 'documents' | 'ids' | 'categories' | 'activity';
 docId: string;
 operation: 'set' | 'delete';
 data?: unknown;
 timestamp: number;
};

export const CARD_TYPES = [
 'MySSS Card (SSS + Visa)',
 'Visa Card',
 'Mastercard',
 'ATM / Debit Card',
 'Credit Card',
 'American Express',
 'JCB Card',
 'GCash / Maya Card',
] as const;

export const ID_TYPES = [
  'National ID (PhilSys)',
  'SSS',
  'UMID',
  'PhilHealth',
  'Pag-IBIG (HDMF)',
  'TIN (BIR)',
  "Driver's License (LTO)",
  'Passport',
  'PRC License',
  'Postal ID',
  "Voter's ID",
  'GSIS eCard',
  'Senior Citizen ID (OSCA)',
  'PWD ID (NCDA)',
  'NBI Clearance',
  'Police Clearance',
  'Barangay ID',
  'OFW / OWWA e-Card',
  "Seaman's Book (MARINA)",
  'Student / School ID',
  'Company / Employee ID',
  'Other ID',
  ...CARD_TYPES,
] as const;

const ID_TYPE_LABELS: Record<string, string> = {
  SSS: 'Social Security System (SSS)',
  UMID: 'UMID (Unified Multi-Purpose ID)',
  PhilHealth: 'PhilHealth (Philippine Health Insurance)',
  'PRC License': 'PRC License (Professional Regulation Commission)',
  Passport: 'Passport (DFA)',
  'Postal ID': 'Postal ID (PHLPost)',
  "Voter's ID": "Voter's ID (COMELEC)",
};

export function getIdTypeLabel(idType: string): string {
  return ID_TYPE_LABELS[idType] ?? idType;
}

export function isPaymentCardType(idType: string): boolean {
 return (CARD_TYPES as readonly string[]).includes(idType);
}

export interface IdCardData {
 idType: string;
 idNumber: string;
 fullName: string;
 issueDate?: string;
 expiryDate?: string;
 issuingAgency?: string;
 cvv?: string;
 pin?: string;
 notes?: string;
 frontImageBase64?: string;
 backImageBase64?: string;
 accentColor?: string;
  cardPattern?: CardPatternStyle;
}

export interface VaultIdCard extends IdCardData {
 id: string;
 favorite: boolean;
 deletedAt: number | null;
 createdAt: number;
 updatedAt: number;
}

export interface EncryptedIdRecord extends EncryptedPayload {
 id: string;
 favorite: boolean;
 deletedAt: number | null;
 createdAt: number;
 updatedAt: number;
}

