import { describe, expect, it } from 'vitest';
import { parseIdText } from '../idOcrParser';

describe('ID OCR Parser', () => {
  it('extracts SSS number, agency, and full name from SSS card text', () => {
    const sample = `
      SOCIAL SECURITY SYSTEM
      Republic of the Philippines
      SSS NUMBER
      12-3456789-0
      NAME
      JUAN DELA CRUZ
      DATE OF BIRTH
      JAN 01, 1990
      EMPLOYED
    `;
    const parsed = parseIdText(sample);
    expect(parsed.idType).toBe('SSS');
    expect(parsed.idNumber).toBe('12-3456789-0');
    expect(parsed.fullName).toBe('JUAN DELA CRUZ');
    expect(parsed.issuingAgency).toBe('SSS');
  });

  it('extracts MySSS / UMID multi-line given, middle, and surname', () => {
    const sample = `
      SOCIAL SECURITY SYSTEM
      MySSS CARD
      GIVEN NAME
      REDMOND JEROME
      MIDDLE NAME
      MERCADO
      SURNAME
      GONZALES
      33-1234567-8
    `;
    const parsed = parseIdText(sample);
    expect(parsed.idType).toBe('MySSS Card (SSS + Visa)');
    expect(parsed.idNumber).toBe('33-1234567-8');
    expect(parsed.fullName).toBe('REDMOND JEROME MERCADO GONZALES');
  });

  it('extracts PhilSys National ID bilingual Given Names, Middle Name, and Last Name', () => {
    const sample = `
      REPUBLIC OF THE PHILIPPINES
      Philippine Identification Card
      1234-5678-9101-1213
      Apelyido/Last Name
      DELA CRUZ
      Mga Pangalan/Given Names
      JUAN
      Gitnang Apelyido/Middle Name
      S MARTINEZ
    `;
    const parsed = parseIdText(sample);
    expect(parsed.idType).toBe('National ID (PhilSys)');
    expect(parsed.idNumber).toBe('1234-5678-9101-1213');
    expect(parsed.fullName).toBe('JUAN MARTINEZ DELA CRUZ');
  });

  it('extracts PRC ID First-Middle-Last name, Registration Date, and Valid Until date', () => {
    const sample = `
      Republic of the Philippines
      PROFESSIONAL REGULATION COMMISSION
      PROFESSIONAL IDENTIFICATION CARD
      LAST NAME ► DELA ROSA
      FIRST NAME ► CARLO
      MIDDLE NAME ► MENDOZA
      REGISTRATION NO. ► 0284713
      REGISTRATION DATE ► 03/10/2025
      VALID UNTIL ► 03/10/2030
    `;
    const parsed = parseIdText(sample);
    expect(parsed.idType).toBe('PRC License');
    expect(parsed.issuingAgency).toBe('PRC');
    expect(parsed.idNumber).toBe('0284713');
    expect(parsed.fullName).toBe('CARLO MENDOZA DELA ROSA');
    expect(parsed.issueDate).toBe('2025-03-10');
    expect(parsed.expiryDate).toBe('2030-03-10');
  });
});

