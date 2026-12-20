import { describe, expect, it } from 'vitest';
import { classifyScan } from '../documentClassifier';

describe('classifyScan', () => {
  it('routes a Philippine National ID to IDs with a high-confidence type', () => {
    const r = classifyScan(
      'Republic of the Philippines\nPhilippine Identification Card\nPHILSYS\nNational ID No. 1234-5678-9012-3456\nSurname\nDELA CRUZ'
    );
    expect(r.destination).toBe('ids');
    expect(r.idType).toBe('National ID (PhilSys)');
    expect(r.confidence).toBe('high');
  });

  it('routes a passport to IDs only with supporting words', () => {
    expect(classifyScan('REPUBLIC OF THE PHILIPPINES\nPASSPORT\nP<PHLDELA<CRUZ<<JUAN').idType).toBe('Passport');
    expect(classifyScan('PASSPORT of a sample traveller from a foreign office').idType).toBeUndefined();
  });

  it('routes receipts, certificates and contracts to Docs', () => {
    expect(classifyScan('OFFICIAL RECEIPT\nOR No. 00123\nVATable Sales 100.00\nTOTAL 112.00').destination).toBe('docs');
    expect(classifyScan('CERTIFICATE OF COMPLETION\nThis is to certify that Juan completed the course.').label).toBe('Certificate');
    expect(classifyScan('CONTRACT OF LEASE\nWHEREAS the parties agree\nHEREINAFTER the Lessor').label).toBe('Contract');
  });

  it('never auto-routes uncertain or empty scans', () => {
    for (const text of ['', 'asdf qwer zxcv', 'VISA 4111 1111 1111 1111 VALID THRU 12/28']) {
      const r = classifyScan(text);
      expect(r.destination).toBeNull();
      expect(r.label).toBe('Document detected — Choose where to save.');
    }
  });

  it('does not suggest a payment card as an ID', () => {
    expect(classifyScan('VISA 4111 1111 1111 1111 VALID THRU 12/28').idType).toBeUndefined();
  });
});
