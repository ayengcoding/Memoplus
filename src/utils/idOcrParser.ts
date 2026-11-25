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
  return s
    .replace(/[|_~`"“”'‘’•·]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanNamePart(s: string): string {
  return cleanLine(s)
    .replace(/^[^A-Za-z]+|[^A-Za-z.]+$/g, '')
    // Drop isolated 1-letter OCR noise at start (e.g. "S MARTINEZ" from hologram)
    .replace(/^[A-Za-z]\s+(?=[A-Za-z]{2,})/, '')
    .trim();
}

const NON_NAME_KEYWORDS =
  /\b(REPUBLIC|PHILIPPINES|SOCIAL|SECURITY|SYSTEM|PHILHEALTH|PHILSYS|UNIFIED|MULTI|PURPOSE|COMMISSION|REGULATION|TRANSPORTATION|AUTHORITY|INTERNAL|REVENUE|PASSPORT|CARD|VISA|MASTERCARD|UNIONBANK|BANCNET|BDO|BPI|METROBANK|DATE|BIRTH|SEX|MALE|FEMALE|ADDRESS|SIGNATURE|MEMBER|EMPLOYED|MEMBERSHIP|TYPE|VALID|THRU|EXPIRY|NUMBER|CRN|TIN|SSS|UMID|PRC|LTO|PSA|HDMF|SPECIMEN|SAMPLE|DUMMY|BANK|AUTHORIZED|GIVEN|NAMES?|MIDDLE|LAST|SURNAME|APELYIDO|PANGALAN|GITNANG|FULL)\b/i;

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
  const regNoMatch = rawText.match(
    /(?:REGISTRATION\s*NO\.?|REG\.?\s*NO\.?|LICENSE\s*NO\.?|ID\s*NO\.?)[:\s►▶>|•\-]*([A-Z0-9-]{5,20})/i
  );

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
  } else if (regNoMatch) {
    result.idNumber = regNoMatch[1].trim();
  }

  // 3. Extract Name from common ID labels (Given / Middle / Surname or Full Name)
  const extractAfterLabel = (labelRegex: RegExp): string | undefined => {
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(labelRegex);
      if (m) {
        const inline = cleanNamePart(
          lines[i].slice((m.index ?? 0) + m[0].length).replace(/^[:/\s\-►▶>|•]+/, '')
        );
        if (
          inline.replace(/[^A-Za-z]/g, '').length >= 2 &&
          !NON_NAME_KEYWORDS.test(inline) &&
          !/^\d[\d-\s]+$/.test(inline)
        ) {
          return inline;
        }
        for (let offset = 1; offset <= 2 && i + offset < lines.length; offset++) {
          const candidate = cleanNamePart(lines[i + offset]);
          if (
            candidate.replace(/[^A-Za-z]/g, '').length >= 2 &&
            !NON_NAME_KEYWORDS.test(candidate) &&
            !/^\d[\d-\s]+$/.test(candidate)
          ) {
            return candidate;
          }
        }
      }
    }
    return undefined;
  };

  const given = extractAfterLabel(/\b(?:MGA\s*PANGALAN\s*\/\s*)?(?:GIVEN|FIRST)\s*NAMES?\b|\bMGA\s*PANGALAN\b/i);
  const middle = extractAfterLabel(/\b(?:GITNANG\s*APELYIDO\s*\/\s*)?MIDDLE\s*NAMES?\b|\bGITNANG\s*APELYIDO\b/i);
  const surname = extractAfterLabel(/\b(?:APELYIDO\s*\/\s*)?(?:SURNAME|LAST\s*NAME)\b|\bAPELYIDO\b/i);

  if (given || surname) {
    result.fullName = [given, middle, surname]
      .map((p) => (p ? cleanNamePart(p) : ''))
      .filter((p) => p.replace(/[^A-Za-z]/g, '').length >= 2)
      .join(' ');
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
  const normalizeIsoDate = (raw: string): string => {
    const trimmed = raw.trim();
    const iso = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (iso) {
      return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
    }
    const slash = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
    if (slash) {
      const a = Number(slash[1]);
      const b = Number(slash[2]);
      const yyyy = slash[3];
      const [mm, dd] = a <= 12 ? [a, b] : b <= 12 ? [b, a] : [a, b];
      return `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      const yyyy = parsed.getFullYear();
      const mm = String(parsed.getMonth() + 1).padStart(2, '0');
      const dd = String(parsed.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }
    return trimmed;
  };

  const dateValuePattern =
    '([A-Za-z]{3,9}\\s+\\d{1,2},?\\s+\\d{4}|\\d{4}[-/]\\d{1,2}[-/]\\d{1,2}|\\d{1,2}[-/]\\d{1,2}[-/]\\d{4}|\\d{2}\\/\\d{2})';

  const issueMatch = rawText.match(
    new RegExp(
      `(?:REGISTRATION\\s*DATE|REG\\.?\\s*DATE|ISSUED?\\s*DATE|DATE\\s*(?:OF\\s*)?ISSUED?)[:\\s►▶>|•\\-]*${dateValuePattern}`,
      'i'
    )
  );
  if (issueMatch) {
    result.issueDate = normalizeIsoDate(issueMatch[1]);
  }

  const validThru = rawText.match(
    new RegExp(
      `(?:VALID\\s*(?:THRU|UNTIL)|EXPIR(?:Y|ES|ATION)(?:\\s*DATE)?|DATE\\s*OF\\s*EXPIRY|EXP\\.?\\s*DATE)[:\\s►▶>|•\\-]*${dateValuePattern}`,
      'i'
    )
  );
  if (validThru) {
    result.expiryDate = normalizeIsoDate(validThru[1]);
  }

  const cvvMatch = rawText.match(/\b(?:CVV|CVC|CVV2)[:\s]*(\d{3,4})\b/i);
  if (cvvMatch) {
    result.cvv = cvvMatch[1];
  }

  return result;
}

async function preprocessImageForOcr(dataUrl: string): Promise<string> {
  if (typeof document === 'undefined') return dataUrl;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const targetWidth = Math.max(1400, img.width * 2);
      const scale = targetWidth / img.width;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(dataUrl);

      // White background + high-contrast grayscale to suppress colored ID patterns
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.filter = 'grayscale(100%) contrast(155%) brightness(108%)';
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export async function runLocalIdOcr(imageDataUrl: string): Promise<ExtractedIdFields> {
  const processed = await preprocessImageForOcr(imageDataUrl);
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng');
  try {
    const {
      data: { text },
    } = await worker.recognize(processed);
    return parseIdText(text);
  } finally {
    await worker.terminate();
  }
}
