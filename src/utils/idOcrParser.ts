export interface ExtractedIdFields {
  idType?: string;
  idNumber?: string;
  fullName?: string;
  issuingAgency?: string;
  issueDate?: string;
  expiryDate?: string;
  cvv?: string;
  rawText: string;
}

function cleanLine(s: string): string {
  return s.replace(/[|_~`]+/g, ' ').replace(/\s+/g, ' ').trim();
}

const NON_NAME_KEYWORDS =
  /\b(REPUBLIC|PHILIPPINES|SOCIAL|SECURITY|SYSTEM|PHILHEALTH|PHILSYS|UNIFIED|MULTI|PURPOSE|COMMISSION|REGULATION|TRANSPORTATION|AUTHORITY|INTERNAL|REVENUE|PASSPORT|CARD|VISA|MASTERCARD|UNIONBANK|BANCNET|BDO|BPI|METROBANK|DATE|BIRTH|SEX|MALE|FEMALE|ADDRESS|SIGNATURE|MEMBER|EMPLOYED|MEMBERSHIP|TYPE|VALID|THRU|EXPIRY|NUMBER|CRN|TIN|SSS|UMID|PRC|LTO|PSA|HDMF|SPECIMEN|SAMPLE|DUMMY|BANK|AUTHORIZED)\b/i;

function looksLikePersonName(candidate: string): boolean {
  const cleaned = cleanLine(candidate.replace(/^[^A-Za-z]+|[^A-Za-z.]+$/g, ''));
  if (!cleaned || cleaned.length < 4 || cleaned.length > 48) return false;
  if (/\d/.test(cleaned)) return false;
  if (NON_NAME_KEYWORDS.test(cleaned)) return false;
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.length > 5) return false;
  return words.every((w) => /^[A-Za-z][A-Za-z.'-]*$/.test(w));
}

export function parseIdText(rawText: string): ExtractedIdFields {
  const upper = rawText.toUpperCase();
  const lines = rawText
    .split(/\r?\n/)
    .map(cleanLine)
    .filter((l) => l.length > 1);

  const result: ExtractedIdFields = { rawText };

  // 1. Detect ID / Card Type & Issuing Agency
  if (upper.includes('MYSSS') || (upper.includes('SSS') && upper.includes('VISA'))) {
    result.idType = 'MySSS Card (SSS + Visa)';
    result.issuingAgency = 'SSS / UnionBank';
  } else if (upper.includes('UNIFIED MULTI-PURPOSE') || upper.includes('UMID')) {
    result.idType = 'UMID';
    result.issuingAgency = 'SSS / GSIS / PhilHealth';
  } else if (upper.includes('SOCIAL SECURITY') || /\bSSS\b/.test(upper)) {
    result.idType = 'SSS';
    result.issuingAgency = 'SSS';
  } else if (upper.includes('PHILHEALTH')) {
    result.idType = 'PhilHealth';
    result.issuingAgency = 'PhilHealth';
  } else if (upper.includes('PROFESSIONAL REGULATION') || /\bPRC\b/.test(upper)) {
    result.idType = 'PRC License';
    result.issuingAgency = 'PRC';
  } else if (upper.includes('PHILSYS') || upper.includes('PHILIPPINE IDENTIFICATION')) {
    result.idType = 'National ID (PhilSys)';
    result.issuingAgency = 'PSA';
  } else if (
    upper.includes('LAND TRANSPORTATION') ||
    /\bLTO\b/.test(upper) ||
    upper.includes('DRIVER')
  ) {
    result.idType = "Driver's License (LTO)";
    result.issuingAgency = 'LTO';
  } else if (upper.includes('PASSPORT')) {
    result.idType = 'Passport';
    result.issuingAgency = 'DFA';
  } else if (upper.includes('PAG-IBIG') || upper.includes('HDMF')) {
    result.idType = 'Pag-IBIG (HDMF)';
    result.issuingAgency = 'Pag-IBIG';
  } else if (upper.includes('INTERNAL REVENUE') || /\bTIN\b/.test(upper)) {
    result.idType = 'TIN (BIR)';
    result.issuingAgency = 'BIR';
  } else if (upper.includes('MASTERCARD')) {
    result.idType = 'Mastercard';
  } else if (upper.includes('VISA')) {
    result.idType = 'Visa Card';
  }

  // 2. Extract ID / Card Number
  const sssMatch = rawText.match(/\b\d{2}\s*-\s*\d{7}\s*-\s*\d\b/);
  const crnMatch = rawText.match(/\b\d{4}\s*-\s*\d{7}\s*-\s*\d\b/);
  const card16Match = rawText.match(/\b(?:\d{4}[\s-]){3}\d{4}\b/);
  const philHealthMatch = rawText.match(/\b\d{2}\s*-\s*\d{9}\s*-\s*\d\b/);
  const tinMatch = rawText.match(/\b\d{3}\s*-\s*\d{3}\s*-\s*\d{3}(?:\s*-\s*\d{3})?\b/);

  if (sssMatch) {
    result.idNumber = sssMatch[0].replace(/\s+/g, '');
  } else if (crnMatch) {
    result.idNumber = crnMatch[0].replace(/\s+/g, '');
  } else if (philHealthMatch) {
    result.idNumber = philHealthMatch[0].replace(/\s+/g, '');
  } else if (card16Match) {
    result.idNumber = card16Match[0].replace(/\s+/g, ' ').trim();
  } else if (tinMatch) {
    result.idNumber = tinMatch[0].replace(/\s+/g, '');
  }

  // 3. Extract Name from common ID labels (Given / Middle / Surname or Full Name)
  const extractAfterLabel = (labelRegex: RegExp): string | undefined => {
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(labelRegex);
      if (m) {
        const inline = cleanLine(
          lines[i].slice((m.index ?? 0) + m[0].length).replace(/^[:\s-]+/, '')
        );
        if (inline && inline.length >= 2 && !NON_NAME_KEYWORDS.test(inline)) {
          return inline;
        }
        for (let offset = 1; offset <= 2 && i + offset < lines.length; offset++) {
          const candidate = lines[i + offset];
          if (candidate.length >= 2 && !NON_NAME_KEYWORDS.test(candidate) && !/^\d[\d-\s]+$/.test(candidate)) {
            return candidate;
          }
        }
      }
    }
    return undefined;
  };

  const given = extractAfterLabel(/\bGIVEN\s*NAME\b/i);
  const middle = extractAfterLabel(/\bMIDDLE\s*NAME\b/i);
  const surname = extractAfterLabel(/\b(?:SURNAME|LAST\s*NAME)\b/i);

  if (given || surname) {
    result.fullName = [given, middle, surname].filter(Boolean).join(' ');
  } else {
    const labeledName = extractAfterLabel(/\b(?:FULL\s*NAME|CARDHOLDER|NAME)\b/i);
    if (labeledName && !/\d/.test(labeledName)) {
      result.fullName = labeledName;
    } else {
      // Fallback: find a clean person-name line anywhere on the card (e.g. JUAN DELA CRUZ)
      const fallback = lines.find((l) => looksLikePersonName(l));
      if (fallback) {
        result.fullName = cleanLine(fallback.replace(/^[^A-Za-z]+|[^A-Za-z.]+$/g, ''));
      }
    }
  }

  // 4. Extract Expiry / Issue Dates & CVV
  const validThru = rawText.match(
    /(?:VALID\s*THRU|EXPIRY|EXPIRES?)[:\s]*(\d{2}\/\d{2,4}|\d{4}-\d{2}-\d{2})/i
  );
  if (validThru) {
    result.expiryDate = validThru[1];
  }

  const cvvMatch = rawText.match(/\b(?:CVV|CVC|CVV2)[:\s]*(\d{3,4})\b/i);
  if (cvvMatch) {
    result.cvv = cvvMatch[1];
  }

  return result;
}

export async function runLocalIdOcr(imageDataUrl: string): Promise<ExtractedIdFields> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng');
  try {
    const {
      data: { text },
    } = await worker.recognize(imageDataUrl);
    return parseIdText(text);
  } finally {
    await worker.terminate();
  }
}
