import type { VaultIdCard } from '@/types';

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

export async function downloadIdAsPdf(card: VaultIdCard): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;
  let y = 18;

  // Header Banner
  doc.setFillColor(79, 70, 229); // Indigo-600
  doc.roundedRect(margin, y, pageWidth - margin * 2, 22, 3, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(card.idType, margin + 6, y + 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `${card.issuingAgency || 'Digital ID'}  •  Generated via Memo+`,
    margin + 6,
    y + 17
  );

  y += 30;

  // Details Card
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 38, 3, 3, 'FD');

  doc.setTextColor(100, 116, 139);
  doc.setFontSize(9);
  doc.text('FULL NAME', margin + 6, y + 8);
  doc.text('ID NUMBER', pageWidth / 2 + 4, y + 8);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(card.fullName || '-', margin + 6, y + 15);
  doc.text(card.idNumber || '-', pageWidth / 2 + 4, y + 15);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.setFontSize(9);
  doc.text('ISSUE DATE', margin + 6, y + 25);
  doc.text('EXPIRY DATE', pageWidth / 2 + 4, y + 25);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10.5);
  doc.text(card.issueDate || 'N/A', margin + 6, y + 32);
  doc.text(card.expiryDate || 'N/A', pageWidth / 2 + 4, y + 32);

  y += 46;

  // Front & Back Photos side by side
  if (card.frontImageBase64 || card.backImageBase64) {
    const colWidth = (pageWidth - margin * 2 - 8) / 2;
    const maxImgHeight = 72;

    if (card.frontImageBase64) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(51, 65, 85);
      doc.text('Front Side', margin, y);

      const dims = await getImageDimensions(card.frontImageBase64);
      const ratio = Math.min(colWidth / dims.width, maxImgHeight / dims.height);
      const w = dims.width * ratio;
      const h = dims.height * ratio;
      const format = card.frontImageBase64.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(card.frontImageBase64, format, margin, y + 4, w, h);
    }

    if (card.backImageBase64) {
      const rightX = margin + colWidth + 8;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(51, 65, 85);
      doc.text('Back Side', rightX, y);

      const dims = await getImageDimensions(card.backImageBase64);
      const ratio = Math.min(colWidth / dims.width, maxImgHeight / dims.height);
      const w = dims.width * ratio;
      const h = dims.height * ratio;
      const format = card.backImageBase64.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(card.backImageBase64, format, rightX, y + 4, w, h);
    }

    y += maxImgHeight + 14;
  }

  if (card.notes) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    doc.text('Notes', margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    const lines = doc.splitTextToSize(card.notes, pageWidth - margin * 2);
    doc.text(lines, margin, y + 6);
  }

  const safeName = `${card.idType}-${card.fullName}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  doc.save(`${safeName || 'digital-id'}.pdf`);
}

export function printIdCard(card: VaultIdCard): void {
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) return;

  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  win.document.write(`<!doctype html>
<html>
<head>
  <title>${esc(card.idType)} - ${esc(card.fullName)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; padding: 32px; color: #0f172a; }
    .header { background: #4f46e5; color: #fff; padding: 16px 20px; border-radius: 10px; margin-bottom: 20px; }
    .header h1 { margin: 0; font-size: 20px; }
    .header p { margin: 4px 0 0; font-size: 12px; opacity: 0.9; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin-bottom: 24px; }
    .label { font-size: 11px; color: #64748b; text-transform: uppercase; }
    .val { font-size: 14px; font-weight: 600; margin-top: 2px; }
    .photos { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .photo-box { border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px; }
    .photo-box img { width: 100%; max-height: 260px; object-fit: contain; display: block; }
    .notes { margin-top: 20px; padding: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; font-size: 13px; white-space: pre-wrap; }
  </style>
</head>
<body>
  <div class="header">
    <h1>${esc(card.idType)}</h1>
    <p>${esc(card.issuingAgency || 'Digital ID')} • Memo+</p>
  </div>
  <div class="grid">
    <div><div class="label">Full Name</div><div class="val">${esc(card.fullName)}</div></div>
    <div><div class="label">ID Number</div><div class="val">${esc(card.idNumber)}</div></div>
    <div><div class="label">Issue Date</div><div class="val">${esc(card.issueDate || 'N/A')}</div></div>
    <div><div class="label">Expiry Date</div><div class="val">${esc(card.expiryDate || 'N/A')}</div></div>
  </div>
  <div class="photos">
    ${card.frontImageBase64 ? `<div class="photo-box"><div class="label" style="margin-bottom:8px;">Front Side</div><img src="${card.frontImageBase64}" /></div>` : ''}
    ${card.backImageBase64 ? `<div class="photo-box"><div class="label" style="margin-bottom:8px;">Back Side</div><img src="${card.backImageBase64}" /></div>` : ''}
  </div>
  ${card.notes ? `<div class="notes">${esc(card.notes)}</div>` : ''}
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`);
  win.document.close();
}

