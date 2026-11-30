// ─── Exportación de mapas MapLibre GL JS a PNG (con leyenda) y PDF (jsPDF) ────
import type { LegendItem } from '@/shared/components/ScientificLegend';
import { downloadBlob, formatDateTime } from '@/shared/utils/formatters';

export interface MapExportStatRow {
  label: string;
  value: string;
}

export interface MapExportOptions {
  getCanvas: () => HTMLCanvasElement | null;
  filenameBase: string;
  title: string;
  subtitle: string;
  parcelName: string;
  simulationSummary?: string;
  legendTitle: string;
  legendUnit?: string;
  legendItems: LegendItem[];
  statsRows: MapExportStatRow[];
}

const DISCLAIMER_TEXT =
  'Aviso técnico: Los resultados son estimaciones por modelo; su precisión depende del DEM, la lluvia, el suelo y la cobertura.';

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return [100, 116, 139];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function captureCanvasDataUrl(sourceCanvas: HTMLCanvasElement): string {
  try {
    return sourceCanvas.toDataURL('image/png');
  } catch {
    throw new Error(
      'No se pudo capturar el lienzo del mapa (verifica que los tiles del mapa base permitan lectura CORS o cambia a OpenStreetMap).',
    );
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo leer la imagen capturada del mapa.'));
    img.src = src;
  });
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Compone un PNG descargable con encabezado, captura del canvas MapLibre
 * (con `preserveDrawingBuffer: true`), leyenda de colores y aviso de estimación.
 */
export async function exportMapAsPng(options: MapExportOptions): Promise<void> {
  const sourceCanvas = options.getCanvas();
  if (!sourceCanvas) {
    throw new Error('El mapa aún no está listo para exportarse. Espera unos segundos e intenta de nuevo.');
  }

  const mapDataUrl = captureCanvasDataUrl(sourceCanvas);
  const mapImg = await loadImage(mapDataUrl);

  const mapW = Math.max(800, Math.min(1400, sourceCanvas.width || 1000));
  const aspect =
    sourceCanvas.width > 0 && sourceCanvas.height > 0
      ? sourceCanvas.height / sourceCanvas.width
      : 0.6;
  const mapH = Math.max(460, Math.round(mapW * aspect));

  const headerH = 88;
  const sideW = 310;
  const footerH = 44;
  const pad = 20;

  const totalW = pad + mapW + pad + sideW + pad;
  const totalH = headerH + pad + mapH + pad + footerH;

  const out = document.createElement('canvas');
  out.width = totalW;
  out.height = totalH;
  const ctx = out.getContext('2d');
  if (!ctx) {
    throw new Error('Tu navegador no permite inicializar el lienzo de exportación PNG.');
  }

  // Fondo general
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, totalW, totalH);

  // Encabezado
  ctx.fillStyle = '#14532D';
  ctx.fillRect(0, 0, totalW, headerH);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px Inter, system-ui, sans-serif';
  ctx.fillText(`HydroTerra · ${options.title}`, pad, 34);

  ctx.fillStyle = '#DCFCE7';
  ctx.font = '500 13px Inter, system-ui, sans-serif';
  ctx.fillText(
    `${options.parcelName} · ${options.subtitle} · Generado: ${formatDateTime(new Date())}`,
    pad,
    58,
  );
  if (options.simulationSummary) {
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '400 12px Inter, system-ui, sans-serif';
    ctx.fillText(options.simulationSummary, pad, 76);
  }

  // Badge "Estimado por modelo" en encabezado
  const badgeText = 'Estimado por modelo';
  ctx.font = '700 12px Inter, system-ui, sans-serif';
  const badgeW = ctx.measureText(badgeText).width + 24;
  ctx.fillStyle = '#FFFBEB';
  ctx.fillRect(totalW - pad - badgeW, 24, badgeW, 28);
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(totalW - pad - badgeW, 24, badgeW, 28);
  ctx.fillStyle = '#92400E';
  ctx.fillText(badgeText, totalW - pad - badgeW + 12, 42);

  // Imagen del mapa MapLibre
  const mapX = pad;
  const mapY = headerH + pad;
  ctx.drawImage(mapImg, mapX, mapY, mapW, mapH);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(mapX, mapY, mapW, mapH);

  // Panel lateral derecho: Leyenda + Estadísticas
  const sideX = mapX + mapW + pad;
  let cy = mapY;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(sideX, cy, sideW, mapH);
  ctx.strokeStyle = '#CBD5E1';
  ctx.strokeRect(sideX, cy, sideW, mapH);

  cy += 26;
  ctx.fillStyle = '#1E293B';
  ctx.font = '700 14px Inter, system-ui, sans-serif';
  ctx.fillText(options.legendTitle.toUpperCase(), sideX + 14, cy);

  if (options.legendUnit) {
    cy += 18;
    ctx.fillStyle = '#475569';
    ctx.font = '600 12px monospace';
    ctx.fillText(`Unidad: ${options.legendUnit}`, sideX + 14, cy);
  }

  cy += 18;
  for (const item of options.legendItems) {
    ctx.fillStyle = item.color;
    ctx.fillRect(sideX + 14, cy, 22, 14);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(sideX + 14, cy, 22, 14);

    ctx.fillStyle = '#1E293B';
    ctx.font = '600 12px Inter, system-ui, sans-serif';
    ctx.fillText(item.label, sideX + 44, cy + 11);

    ctx.fillStyle = '#475569';
    ctx.font = '500 11px monospace';
    const rangeW = ctx.measureText(item.range).width;
    ctx.fillText(item.range, sideX + sideW - 14 - rangeW, cy + 11);
    cy += 24;
  }

  if (options.statsRows.length > 0 && cy < mapY + mapH - 60) {
    cy += 14;
    ctx.strokeStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.moveTo(sideX + 14, cy);
    ctx.lineTo(sideX + sideW - 14, cy);
    ctx.stroke();

    cy += 22;
    ctx.fillStyle = '#1E293B';
    ctx.font = '700 13px Inter, system-ui, sans-serif';
    ctx.fillText('ESTADÍSTICAS', sideX + 14, cy);

    cy += 18;
    for (const row of options.statsRows) {
      if (cy > mapY + mapH - 18) break;
      ctx.fillStyle = '#475569';
      ctx.font = '500 12px Inter, system-ui, sans-serif';
      ctx.fillText(row.label, sideX + 14, cy);

      ctx.fillStyle = '#0F172A';
      ctx.font = '700 12px monospace';
      const valW = ctx.measureText(row.value).width;
      ctx.fillText(row.value, sideX + sideW - 14 - valW, cy);
      cy += 20;
    }
  }

  // Pie con aviso de estimación
  const footerY = totalH - footerH;
  ctx.fillStyle = '#FFFBEB';
  ctx.fillRect(0, footerY, totalW, footerH);
  ctx.strokeStyle = '#F59E0B';
  ctx.beginPath();
  ctx.moveTo(0, footerY);
  ctx.lineTo(totalW, footerY);
  ctx.stroke();

  ctx.fillStyle = '#92400E';
  ctx.font = '600 12px Inter, system-ui, sans-serif';
  ctx.fillText(DISCLAIMER_TEXT, pad, footerY + 26);

  const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, 'image/png'));
  if (!blob) {
    throw new Error('No se pudo generar el archivo PNG.');
  }

  const stamp = new Date().toISOString().slice(0, 10);
  downloadBlob(blob, `${slugify(options.filenameBase)}-${stamp}.png`);
}

/**
 * Genera un documento PDF A4 horizontal con jsPDF incluyendo título, captura del mapa,
 * leyenda de colores, tabla de estadísticas y aviso técnico de estimación.
 */
export async function exportMapAsPdf(options: MapExportOptions): Promise<void> {
  const sourceCanvas = options.getCanvas();
  if (!sourceCanvas) {
    throw new Error('El mapa aún no está listo para exportarse. Espera unos segundos e intenta de nuevo.');
  }

  const mapDataUrl = captureCanvasDataUrl(sourceCanvas);
  const { jsPDF } = await import('jspdf');

  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = pdf.internal.pageSize.getWidth(); // 297 mm
  const pageH = pdf.internal.pageSize.getHeight(); // 210 mm
  const margin = 12;

  // Banda superior corporativa
  pdf.setFillColor(20, 83, 45);
  pdf.rect(0, 0, pageW, 24, 'F');

  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(14);
  pdf.text(`HydroTerra — ${options.title}`, margin, 10.5);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(220, 252, 231);
  pdf.text(
    `${options.parcelName} · ${options.subtitle} · Generado: ${formatDateTime(new Date())}`,
    margin,
    17,
  );
  if (options.simulationSummary) {
    pdf.setFontSize(8);
    pdf.setTextColor(226, 232, 240);
    pdf.text(options.simulationSummary, margin, 21.5);
  }

  // Badge "Estimado por modelo"
  const badgeW = 42;
  pdf.setFillColor(255, 251, 235);
  pdf.setDrawColor(217, 119, 6);
  pdf.roundedRect(pageW - margin - badgeW, 7, badgeW, 8, 1.5, 1.5, 'FD');
  pdf.setTextColor(146, 64, 14);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8);
  pdf.text('Estimado por modelo', pageW - margin - badgeW + 4.5, 12.2);

  // Área del mapa (izquierda) y panel de leyenda + estadísticas (derecha)
  const contentTop = 29;
  const footerHeight = 14;
  const contentH = pageH - contentTop - footerHeight - 4;
  const sideW = 82;
  const gap = 6;
  const mapMaxW = pageW - margin * 2 - sideW - gap;

  const canvasAspect =
    sourceCanvas.width > 0 && sourceCanvas.height > 0
      ? sourceCanvas.height / sourceCanvas.width
      : 0.62;
  let drawW = mapMaxW;
  let drawH = drawW * canvasAspect;
  if (drawH > contentH) {
    drawH = contentH;
    drawW = drawH / canvasAspect;
  }

  const mapX = margin;
  const mapY = contentTop;
  pdf.addImage(mapDataUrl, 'PNG', mapX, mapY, drawW, drawH);
  pdf.setDrawColor(203, 213, 225);
  pdf.rect(mapX, mapY, drawW, drawH);

  // Panel derecho: Leyenda + Estadísticas
  const sideX = margin + mapMaxW + gap;
  pdf.setFillColor(255, 255, 255);
  pdf.setDrawColor(203, 213, 225);
  pdf.roundedRect(sideX, contentTop, sideW, contentH, 1.5, 1.5, 'FD');

  let y = contentTop + 7;
  pdf.setTextColor(30, 41, 59);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.5);
  pdf.text(options.legendTitle.toUpperCase(), sideX + 4, y);

  if (options.legendUnit) {
    y += 4.5;
    pdf.setTextColor(71, 85, 105);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.text(`Unidad: ${options.legendUnit}`, sideX + 4, y);
  }

  y += 5;
  for (const item of options.legendItems) {
    const [r, g, b] = hexToRgbTuple(item.color);
    pdf.setFillColor(r, g, b);
    pdf.setDrawColor(71, 85, 105);
    pdf.rect(sideX + 4, y - 3, 6, 3.8, 'FD');

    pdf.setTextColor(30, 41, 59);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8);
    pdf.text(item.label, sideX + 12, y);

    pdf.setTextColor(71, 85, 105);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.5);
    pdf.text(item.range, sideX + sideW - 4, y, { align: 'right' });
    y += 6.2;
  }

  if (options.statsRows.length > 0) {
    y += 3;
    pdf.setDrawColor(226, 232, 240);
    pdf.line(sideX + 4, y, sideX + sideW - 4, y);
    y += 6;

    pdf.setTextColor(30, 41, 59);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.text('ESTADÍSTICAS', sideX + 4, y);
    y += 5.5;

    for (const row of options.statsRows) {
      if (y > contentTop + contentH - 5) break;
      pdf.setTextColor(71, 85, 105);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.text(row.label, sideX + 4, y);

      pdf.setTextColor(15, 23, 42);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8);
      pdf.text(row.value, sideX + sideW - 4, y, { align: 'right' });
      y += 5.5;
    }
  }

  // Pie de página con aviso de estimación
  const footerY = pageH - footerHeight;
  pdf.setFillColor(255, 251, 235);
  pdf.setDrawColor(217, 119, 6);
  pdf.rect(margin, footerY, pageW - margin * 2, 10, 'FD');
  pdf.setTextColor(146, 64, 14);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8);
  pdf.text(DISCLAIMER_TEXT, margin + 3, footerY + 6.2);

  const stamp = new Date().toISOString().slice(0, 10);
  pdf.save(`${slugify(options.filenameBase)}-${stamp}.pdf`);
}
