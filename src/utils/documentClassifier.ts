import { ID_TYPES, CARD_TYPES, type IdCardData } from '@/types';
import { parseIdText } from './idOcrParser';

// Rule-based, on-device classification of scanned text.
// Results are suggestions only: the scanner always asks the user to confirm.
// Raw OCR text is used in memory and never stored or logged.

export type ScanDestination = 'ids' | 'docs';
export type ScanConfidence = 'high' | 'medium' | 'low' | 'none';

export interface ScanClassification {
  /** null means the user must choose the destination. */
  destination: ScanDestination | null;
  /** Text shown to the user, e.g. "Philippine National ID (PhilSys)" or "Document detected — Choose where to save." */
  label: string;
  /** Only set when the evidence supports one of the supported ID types. */
  idType?: string;
  /** Docs category used when saving to Docs (one of the app's default categories). */
  docsCategory?: string;
  confidence: ScanConfidence;
  suggestedTitle: string;
  idFields: Partial<Pick<IdCardData, 'idNumber' | 'fullName' | 'issueDate' | 'expiryDate' | 'issuingAgency'>>;
}

interface IdRule {
  idType: string;
  /** Any one of these patterns identifies the card. */
  identify: RegExp[];
  /** When given, the card also needs one of these supporting words. */
  support?: RegExp;
}

// Ordered from most to least specific.
const ID_RULES: IdRule[] = [
  { idType: 'National ID (PhilSys)', identify: [/PHILSYS/, /PHILIPPINE IDENTIFICATION/, /PAMBANSANG PAGKAKAKILANLAN/, /PHILIPPINE NATIONAL ID/] },
  { idType: 'Passport', identify: [/\bPASSPORT\b/, /\bPASAPORTE\b/], support: /REPUBLIC OF THE PHILIPPINES|\bDFA\b|\bP<PHL/ },
  { idType: "Driver's License (LTO)", identify: [/LAND TRANSPORTATION/, /\bLTO\b/, /DRIVER'?S LICENSE/, /NON-PROFESSIONAL/] },
  { idType: 'UMID', identify: [/UNIFIED MULTI-PURPOSE/, /\bUMID\b/] },
  { idType: 'PhilHealth', identify: [/PHILHEALTH/] },
  { idType: 'SSS', identify: [/SOCIAL SECURITY SYSTEM/, /\bSSS\b/] },
  { idType: 'PRC License', identify: [/PROFESSIONAL REGULATION/, /\bPRC\b/] },
  { idType: 'Postal ID', identify: [/POSTAL ID/, /PHLPOST/] },
  { idType: "Voter's ID", identify: [/COMELEC/, /\bVOTER'?S?\b/] },
  { idType: 'Pag-IBIG (HDMF)', identify: [/PAG-?IBIG/, /\bHDMF\b/] },
  { idType: 'TIN (BIR)', identify: [/INTERNAL REVENUE/, /\bTIN\b/] },
  { idType: 'GSIS eCard', identify: [/\bGSIS\b/] },
  { idType: 'Senior Citizen ID (OSCA)', identify: [/SENIOR CITIZEN/, /\bOSCA\b/] },
  { idType: 'PWD ID (NCDA)', identify: [/PERSON WITH DISABILITY/, /\bNCDA\b/] },
  { idType: 'Barangay ID', identify: [/BARANGAY/], support: /\bID\b|IDENTIFICATION/ },
  { idType: 'Student / School ID', identify: [/STUDENT/, /SCHOOL ID/, /\bUNIVERSITY\b/, /\bCOLLEGE\b/, /\bLEARNER\b/], support: /\bID\b|IDENTIFICATION/ },
  { idType: 'Company / Employee ID', identify: [/EMPLOYEE/, /COMPANY ID/], support: /\bID\b|IDENTIFICATION/ },
  { idType: 'Other ID', identify: [/IDENTIFICATION CARD/, /VALID ID/, /\bID CARD\b/, /IDENTITY CARD/] },
];

const RECEIPT_HINTS = [/OFFICIAL RECEIPT/, /SALES INVOICE/, /\bRECEIPT\b/, /\bOR NO\b/, /\bTOTAL\b/, /\bVATABLE\b/, /\bVAT\b/, /\bCHANGE\b/, /AMOUNT PAID/];
const CERTIFICATE_HINTS = [/CERTIFICATE/, /HEREBY CERTIFY/, /THIS IS TO CERTIFY/, /CERTIFIED TRUE/, /\bCERTIFIES\b/];
const CONTRACT_HINTS = [/CONTRACT/, /AGREEMENT/, /WHEREAS/, /HEREINAFTER/, /\bPARTIES\b/, /IN WITNESS WHEREOF/, /TERMS AND CONDITIONS/];
const LETTER_HINTS = [/^\s*DEAR\b/m, /TO WHOM IT MAY CONCERN/, /SINCERELY/, /RESPECTFULLY/, /YOURS TRULY/];
const BUSINESS_CARD_HINTS = [/@/, /WWW\./, /\+63/, /\b09\d{9}\b/];

function countHits(text: string, hints: RegExp[]): number {
  return hints.reduce((n, re) => (re.test(text) ? n + 1 : n), 0);
}

function unknown(suggestedTitle: string): ScanClassification {
  return {
    destination: null,
    label: 'Document detected — Choose where to save.',
    confidence: 'none',
    suggestedTitle,
    idFields: {},
  };
}

export function classifyScan(rawText: string): ScanClassification {
  const today = new Date().toLocaleDateString();
  const text = rawText.toUpperCase().replace(/\s+/g, ' ').trim();
  const fallbackTitle = `Scanned document ${today}`;

  if (text.length < 15) {
    return unknown(fallbackTitle);
  }

  // 1. Identification cards (never save automatically: the user confirms).
  const parsed = parseIdText(rawText);
  for (const rule of ID_RULES) {
    const hit = rule.identify.some((re) => re.test(text));
    if (!hit) continue;
    if (rule.support && !rule.support.test(text)) continue;
    if (!(ID_TYPES as readonly string[]).includes(rule.idType)) continue;
    if ((CARD_TYPES as readonly string[]).includes(rule.idType)) continue;
    const strong = Boolean(parsed.idNumber) || (rule.support !== undefined);
    return {
      destination: 'ids',
      label: rule.idType,
      idType: rule.idType,
      confidence: strong ? 'high' : 'medium',
      suggestedTitle: rule.idType,
      idFields: {
        idNumber: parsed.idNumber,
        fullName: parsed.fullName,
        issueDate: parsed.issueDate,
        expiryDate: parsed.expiryDate,
        issuingAgency: parsed.issuingAgency,
      },
    };
  }

  // 2. Documents.
  const receiptHits = countHits(text, RECEIPT_HINTS);
  if (receiptHits >= 2) {
    return {
      destination: 'docs',
      label: 'Receipt',
      docsCategory: 'Shopping',
      confidence: receiptHits >= 3 ? 'high' : 'medium',
      suggestedTitle: `Receipt ${today}`,
      idFields: {},
    };
  }

  const certHits = countHits(text, CERTIFICATE_HINTS);
  if (certHits >= 1) {
    return {
      destination: 'docs',
      label: 'Certificate',
      docsCategory: 'Education',
      confidence: certHits >= 2 ? 'high' : 'medium',
      suggestedTitle: 'Certificate',
      idFields: {},
    };
  }

  const contractHits = countHits(text, CONTRACT_HINTS);
  if (contractHits >= 2) {
    return {
      destination: 'docs',
      label: 'Contract',
      docsCategory: 'Work',
      confidence: contractHits >= 3 ? 'high' : 'medium',
      suggestedTitle: 'Contract',
      idFields: {},
    };
  }

  const letterHits = countHits(text, LETTER_HINTS);
  if (letterHits >= 1 && text.length > 200) {
    return {
      destination: 'docs',
      label: 'Letter',
      docsCategory: 'Work',
      confidence: letterHits >= 2 ? 'medium' : 'low',
      suggestedTitle: 'Letter',
      idFields: {},
    };
  }

  // Business cards are not in the auto-routing table, so the user picks the destination.
  if (text.length < 400 && countHits(text, BUSINESS_CARD_HINTS) >= 2) {
    return {
      destination: null,
      label: 'Possible business card — Choose where to save.',
      confidence: 'low',
      suggestedTitle: 'Business card',
      idFields: {},
    };
  }

  return unknown(fallbackTitle);
}
