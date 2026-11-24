import { getIdTypeLabel, type VaultIdCard } from '@/types';

export type IdLayoutMode = 'vertical' | 'horizontal';
export type IdPrintSize = 'actual' | 'enlarged' | 'full';

async function getImageDimensions(
  dataUrl: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.width || 1, height: img.height || 1 });
    img.onerror = () => resolve({ width: 85.6, height: 54 });
    img.src = dataUrl;
  });
}

function getBoxSizeMm(size: IdPrintSize, pageWidth: number, pageHeight: number, isHorizontal: boolean) {
  if (size === 'actual') {
    // Standard CR80 physical ID card dimensions (85.6mm x 53.98mm)
    return { maxW: 85.6, maxH: 54 };
  }
  if (size === 'enlarged') {
    return { maxW: 125, maxH: 79 };
  }
  const margin = 15;
  const gap = 8;
  return isHorizontal
    ? { maxW: (pageWidth - margin * 2 - gap) / 2, maxH: pageHeight - margin * 2 }
    : { maxW: pageWidth - margin * 2, maxH: (pageHeight - margin * 2 - gap) / 2 };
}

export async function downloadIdAsPdf(
  card: VaultIdCard,
  mode: IdLayoutMode = 'vertical',
  size: IdPrintSize = 'actual'
): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const orientation = mode === 'horizontal' && size === 'full' ? 'landscape' : 'portrait';
  const doc = new jsPDF({
    orientation,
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
    doc.text(`${getIdTypeLabel(card.idType)} — ${card.idNumber}`, margin, 25);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text(card.fullName, margin, 34);
  } else {
    const isHorizontal = mode === 'horizontal' && images.length === 2;
    const { maxW, maxH } = getBoxSizeMm(size, pageWidth, pageHeight, isHorizontal);

    if (isHorizontal) {
      const totalRowWidth = maxW * 2 + gap;
      const startX = size === 'full' ? margin : Math.max(margin, (pageWidth - totalRowWidth) / 2);
      for (let i = 0; i < images.length; i++) {
        const dims = await getImageDimensions(images[i]);
        const ratio = Math.min(maxW / dims.width, maxH / dims.height);
        const w = dims.width * ratio;
        const h = dims.height * ratio;
        const x = startX + i * (maxW + gap);
        const format = images[i].includes('image/png') ? 'PNG' : 'JPEG';
        doc.addImage(images[i], format, x, margin, w, h);
      }
    } else {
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
  }

  const safeName = `${card.idType}-${card.fullName}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  doc.save(`${safeName || 'digital-id'}.pdf`);
}

export function printIdCard(
  card: VaultIdCard,
  mode: IdLayoutMode = 'vertical',
  size: IdPrintSize = 'actual'
): void {
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) return;

  const images = [card.frontImageBase64, card.backImageBase64].filter(Boolean) as string[];
  const isHorizontal = mode === 'horizontal' && images.length === 2;
  const orientation = mode === 'horizontal' && size === 'full' ? 'landscape' : 'portrait';

  const imgCss =
    size === 'actual'
      ? 'width: 85.6mm; max-height: 54mm;'
      : size === 'enlarged'
      ? isHorizontal
        ? 'width: 90mm; max-height: 57mm;'
        : 'width: 125mm; max-height: 79mm;'
      : isHorizontal
      ? 'max-width: 48%; max-height: 85vh;'
      : `max-width: 100%; max-height: ${images.length === 2 ? '44vh' : '85vh'};`;

  win.document.write(`<!doctype html>
<html>
<head>
  <title>${getIdTypeLabel(card.idType)}</title>
  <style>
    @page { size: A4 ${orientation}; margin: 12mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #fff;
      display: flex;
      justify-content: center;
      align-items: flex-start;
      padding: 6mm;
    }
    .container {
      width: 100%;
      display: flex;
      flex-direction: ${isHorizontal ? 'row' : 'column'};
      gap: 6mm;
      align-items: center;
      justify-content: center;
    }
    .container img {
      ${imgCss}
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
