import type { VaultIdCard } from '@/types';

export interface IdPrintOptions {
  orientation: 'portrait' | 'landscape';
  arrangement: 'inline' | 'stacked';
}

async function getImageDimensions(
  dataUrl: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.width || 1, height: img.height || 1 });
    img.onerror = () => resolve({ width: 16, height: 10 });
    img.src = dataUrl;
  });
}

export async function downloadIdAsPdf(
  card: VaultIdCard,
  options: IdPrintOptions = { orientation: 'portrait', arrangement: 'stacked' }
): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({
    orientation: options.orientation,
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const gap = 8;

  const images = [card.frontImageBase64, card.backImageBase64].filter(Boolean) as string[];

  if (images.length === 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(`${card.idType} — ${card.idNumber}`, margin, 25);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text(card.fullName, margin, 34);
  } else if (options.arrangement === 'inline' && images.length === 2) {
    const maxW = (pageWidth - margin * 2 - gap) / 2;
    const maxH = pageHeight - margin * 2;

    for (let i = 0; i < images.length; i++) {
      const dims = await getImageDimensions(images[i]);
      const ratio = Math.min(maxW / dims.width, maxH / dims.height);
      const w = dims.width * ratio;
      const h = dims.height * ratio;
      const x = margin + i * (maxW + gap);
      const format = images[i].includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(images[i], format, x, margin, w, h);
    }
  } else {
    const maxW = pageWidth - margin * 2;
    const maxH =
      images.length === 2
        ? (pageHeight - margin * 2 - gap) / 2
        : pageHeight - margin * 2;

    let y = margin;
    for (let i = 0; i < images.length; i++) {
      const dims = await getImageDimensions(images[i]);
      const ratio = Math.min(maxW / dims.width, maxH / dims.height);
      const w = dims.width * ratio;
      const h = dims.height * ratio;
      const x = (pageWidth - w) / 2;
      const format = images[i].includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(images[i], format, x, y, w, h);
      y += h + gap;
    }
  }

  const safeName = `${card.idType}-${card.fullName}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  doc.save(`${safeName || 'digital-id'}.pdf`);
}

export function printIdCard(
  card: VaultIdCard,
  options: IdPrintOptions = { orientation: 'portrait', arrangement: 'stacked' }
): void {
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) return;

  const images = [card.frontImageBase64, card.backImageBase64].filter(Boolean) as string[];
  const isInline = options.arrangement === 'inline' && images.length === 2;

  win.document.write(`<!doctype html>
<html>
<head>
  <title>${card.idType}</title>
  <style>
    @page { size: A4 ${options.orientation}; margin: 12mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #fff;
      display: flex;
      justify-content: center;
      align-items: flex-start;
      padding: 8mm;
    }
    .container {
      width: 100%;
      display: flex;
      flex-direction: ${isInline ? 'row' : 'column'};
      gap: 8mm;
      align-items: center;
      justify-content: center;
    }
    .container img {
      max-width: ${isInline ? '48%' : '100%'};
      max-height: ${isInline ? '85vh' : images.length === 2 ? '44vh' : '85vh'};
      width: auto;
      height: auto;
      object-fit: contain;
      display: block;
    }
  </style>
</head>
<body>
  <div class="container">
    ${images.map((src) => `<img src="${src}" />`).join('')}
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`);
  win.document.close();
}
