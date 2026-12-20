import { jsPDF } from 'jspdf';

export interface ScanPageImage {
  dataUrl: string; // JPEG data URL
  width: number;
  height: number;
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mime = /data:([^;]+)/.exec(header)?.[1] ?? 'application/octet-stream';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

/** One page becomes a JPG; several pages become one multi-page PDF. Originals stay as scanned. */
export function buildScanFile(pages: ScanPageImage[], baseName: string): File {
  const safe = (baseName.trim() || 'Scan').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 80);
  if (pages.length === 1) {
    const blob = dataUrlToBlob(pages[0].dataUrl);
    return new File([blob], `${safe}.jpg`, { type: 'image/jpeg' });
  }

  const first = pages[0];
  const pdf = new jsPDF({
    unit: 'px',
    format: [first.width, first.height],
    orientation: first.width > first.height ? 'landscape' : 'portrait',
    compress: true,
  });
  pages.forEach((page, i) => {
    if (i > 0) {
      pdf.addPage(
        [page.width, page.height],
        page.width > page.height ? 'landscape' : 'portrait'
      );
    }
    pdf.addImage(page.dataUrl, 'JPEG', 0, 0, page.width, page.height, undefined, 'FAST');
  });
  const blob = pdf.output('blob');
  return new File([blob], `${safe}.pdf`, { type: 'application/pdf' });
}
