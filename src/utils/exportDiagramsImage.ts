import { jsPDF } from 'jspdf';
import { OptimizationResult } from '../types';
import { fmt, intFmt } from './math';
import { download, saveWithPicker } from './storage';
import { APP_NAME, APP_VERSION_LABEL, buildExportFileName } from './constants';

export interface DiagramOperationItem {
  barId: number;
  isRecovery?: boolean;
  diameter: number;
  barUnits: number; // in cm
  barCount: number;
  cutLength: number; // in cm
  cutCount: number;
  recoveryUnits: number; // in cm
  scrapUnits: number; // in cm
}

/**
 * Disegna una singola scheda del diagramma sul contesto Canvas 2D
 * con coerenza cromatica 1:1 rispetto alla grafica a video:
 * - Tagli: Verde (#16a34a)
 * - Recupero: Blu (#2563eb)
 * - Sfrido: Rosso (#dc2626)
 */
function drawDiagramCard(
  ctx: CanvasRenderingContext2D,
  p: DiagramOperationItem,
  cardX: number,
  currentY: number,
  cardW: number,
  cardHeight: number
) {
  const totalLen = Math.max(1, p.barUnits);

  // Scheda pulita con bordo sottile
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(cardX, currentY, cardW, cardHeight, 10);
  ctx.fill();
  ctx.stroke();

  // Badge circolare numero barre (in alto a destra)
  const badgeSize = 30;
  const badgeX = cardX + cardW - badgeSize - 14;
  const badgeY = currentY + 10;
  ctx.fillStyle = '#0f2942';
  ctx.beginPath();
  ctx.arc(badgeX + badgeSize / 2, badgeY + badgeSize / 2, badgeSize / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`×${intFmt(p.barCount)}`, badgeX + badgeSize / 2, badgeY + badgeSize / 2);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Badge ID (Verde origin o Blu recovery)
  const idBg = p.isRecovery ? '#eff6ff' : '#ecfdf5';
  const idColor = p.isRecovery ? '#1d4ed8' : '#047857';
  const idBorder = p.isRecovery ? '#bfdbfe' : '#a7f3d0';
  ctx.fillStyle = idBg;
  ctx.strokeStyle = idBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(cardX + 12, currentY + 11, 56, 22, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = idColor;
  ctx.font = 'bold 11px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(`ID ${p.barId}`, cardX + 20, currentY + 26);

  // Metadati puliti (Diametro · Barra)
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 12px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  const metaText = `Ø ${p.diameter} mm  ·  Barra ${fmt(p.barUnits / 100)} m`;
  ctx.fillText(metaText, cardX + 78, currentY + 26);

  // Riepilogo testuale coerente con i colori della barra
  const metaWidth = ctx.measureText(metaText).width;
  let tagX = cardX + 94 + metaWidth;
  ctx.font = '600 11px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';

  const cutText = `Taglio: ${p.cutCount > 1 ? `${p.cutCount}× ` : ''}${fmt(p.cutLength / 100)} m`;
  const cutW = ctx.measureText(cutText).width;
  ctx.fillStyle = '#f0fdf4';
  ctx.strokeStyle = '#bbf7d0';
  ctx.beginPath();
  ctx.roundRect(tagX, currentY + 11, cutW + 14, 22, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#15803d';
  ctx.fillText(cutText, tagX + 7, currentY + 26);
  tagX += cutW + 20;

  if (p.recoveryUnits > 0) {
    const recText = `Rec.: ${fmt(p.recoveryUnits / 100)} m`;
    const recW = ctx.measureText(recText).width;
    ctx.fillStyle = '#eff6ff';
    ctx.strokeStyle = '#bfdbfe';
    ctx.beginPath();
    ctx.roundRect(tagX, currentY + 11, recW + 14, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1d4ed8';
    ctx.fillText(recText, tagX + 7, currentY + 26);
    tagX += recW + 20;
  }

  if (p.scrapUnits > 0) {
    const scrapText = `Sfrido: ${fmt(p.scrapUnits / 100)} m`;
    const scrapW = ctx.measureText(scrapText).width;
    ctx.fillStyle = '#fef2f2';
    ctx.strokeStyle = '#fecaca';
    ctx.beginPath();
    ctx.roundRect(tagX, currentY + 11, scrapW + 14, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.fillText(scrapText, tagX + 7, currentY + 26);
  }

  // Barra segmentata ad angoli retti (tecnica)
  const barTrackX = cardX + 14;
  const barTrackY = currentY + 44;
  const barTrackW = cardW - 28;
  const barTrackH = 34;

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(barTrackX, barTrackY, barTrackW, barTrackH);

  // Pezzi di taglio (Verde #16a34a)
  let accumPct = 0;
  const cutPct = p.cutLength / totalLen;
  for (let c = 0; c < p.cutCount; c++) {
    const segX = barTrackX + accumPct * barTrackW;
    const segW = cutPct * barTrackW;
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(segX, barTrackY, segW, barTrackH);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(segX, barTrackY, segW, barTrackH);

    if (segW > 32) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${fmt(p.cutLength / 100)} m`, segX + segW / 2, barTrackY + barTrackH / 2);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    }
    accumPct += cutPct;
  }

  // Segmento recupero (Blu #2563eb)
  if (p.recoveryUnits > 0) {
    const recPct = p.recoveryUnits / totalLen;
    const segX = barTrackX + accumPct * barTrackW;
    const segW = recPct * barTrackW;
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(segX, barTrackY, segW, barTrackH);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(segX, barTrackY, segW, barTrackH);

    if (segW > 36) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`Rec. ${fmt(p.recoveryUnits / 100)} m`, segX + segW / 2, barTrackY + barTrackH / 2);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    }
    accumPct += recPct;
  }

  // Segmento sfrido rimanente (Rosso #dc2626)
  if (p.scrapUnits > 0 && accumPct < 0.999) {
    const scrapW = barTrackW - accumPct * barTrackW;
    const segX = barTrackX + accumPct * barTrackW;
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(segX, barTrackY, scrapW, barTrackH);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(segX, barTrackY, scrapW, barTrackH);

    if (scrapW > 34) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${fmt(p.scrapUnits / 100)} m`, segX + scrapW / 2, barTrackY + barTrackH / 2);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    }
  }

  // Bordo tecnico esterno barra
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  ctx.strokeRect(barTrackX, barTrackY, barTrackW, barTrackH);

  // Quote di taglio anti-sovrapposizione sotto la barra
  ctx.fillStyle = '#334155';
  ctx.font = '600 10px "JetBrains Mono", monospace';
  const cutXs: Array<{ x: number; label: string }> = [];
  let runningCm = 0;
  for (let c = 1; c <= p.cutCount; c++) {
    runningCm += p.cutLength;
    if (runningCm < totalLen) {
      cutXs.push({
        x: barTrackX + (runningCm / totalLen) * barTrackW,
        label: `${fmt(runningCm / 100)} m`,
      });
    }
  }
  if (p.recoveryUnits > 0 && runningCm + p.recoveryUnits < totalLen) {
    const recEnd = runningCm + p.recoveryUnits;
    cutXs.push({
      x: barTrackX + (recEnd / totalLen) * barTrackW,
      label: `${fmt(recEnd / 100)} m`,
    });
  }

  let lastLabelX = -100;
  for (const pt of cutXs) {
    // Tacca verticale
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pt.x, barTrackY + barTrackH);
    ctx.lineTo(pt.x, barTrackY + barTrackH + 6);
    ctx.stroke();

    if (pt.x - lastLabelX >= 48) {
      ctx.textAlign = 'center';
      ctx.fillText(`✂ ${pt.label}`, Math.min(barTrackX + barTrackW - 22, Math.max(barTrackX + 22, pt.x)), barTrackY + barTrackH + 19);
      lastLabelX = pt.x;
    }
  }
  ctx.textAlign = 'left';
}

function buildPages(operations: DiagramOperationItem[]): DiagramOperationItem[][] {
  const maxPage1Cards = 8;
  const maxOtherCards = 9;
  const pages: DiagramOperationItem[][] = [];
  let remaining = [...operations];

  if (remaining.length <= maxPage1Cards) {
    pages.push(remaining);
  } else {
    pages.push(remaining.slice(0, maxPage1Cards));
    remaining = remaining.slice(maxPage1Cards);
    while (remaining.length > 0) {
      pages.push(remaining.slice(0, maxOtherCards));
      remaining = remaining.slice(maxOtherCards);
    }
  }
  return pages;
}

function renderA4PagesToCanvases(
  operations: DiagramOperationItem[],
  result: OptimizationResult,
  projectName?: string
): HTMLCanvasElement[] {
  const dpr = 2;
  const baseWidth = 960;
  const cardHeight = 114;
  const cardGap = 13;
  const fullHeaderHeight = projectName?.trim() ? 148 : 132;
  const compactHeaderHeight = 52;
  const a4PageHeight = Math.round(baseWidth * (297 / 210));
  const pages = buildPages(operations);
  const totalPages = pages.length;

  const dateStr = new Date().toLocaleDateString('it-IT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const usedBarsList = (result.usedByLength || []).map(
    b => `n. ${intFmt(b.qty)} Ø ${b.diameter} da ${fmt(b.length / 100)} m`
  );
  const headerSummaryText = `Barre utilizzate: ${usedBarsList.join('  |  ') || 'Nessuna'}`;
  const cleanProject = projectName?.trim() || '';

  const pageCanvases: HTMLCanvasElement[] = [];

  for (let pIdx = 0; pIdx < totalPages; pIdx++) {
    const pageOps = pages[pIdx];
    const isFirstPage = pIdx === 0;
    const currentHeaderHeight = isFirstPage ? fullHeaderHeight : compactHeaderHeight;

    const pageCanvas = document.createElement('canvas');
    pageCanvas.width = baseWidth * dpr;
    pageCanvas.height = a4PageHeight * dpr;
    const ctx = pageCanvas.getContext('2d');
    if (!ctx) continue;

    ctx.scale(dpr, dpr);

    // Sfondo pagina
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, baseWidth, a4PageHeight);

    // Testata
    ctx.fillStyle = '#0f2942';
    ctx.fillRect(0, 0, baseWidth, currentHeaderHeight);

    if (isFirstPage) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 21px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
      ctx.fillText(`${APP_NAME} — ${APP_VERSION_LABEL}`, 24, 36);

      ctx.fillStyle = '#93c5fd';
      ctx.font = '600 13px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
      ctx.fillText('Piano Operativo di Taglio · Diagrammi Visivi', 24, 57);

      if (cleanProject) {
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 13px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
        ctx.fillText(`Commessa: ${cleanProject}`, 24, 78);
      }

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '12px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`Generato il ${dateStr}`, baseWidth - 24, 36);
      ctx.fillText(`Resa ${fmt(Math.max(0, 100 - result.scrapPct), 1)}% · Sfrido ${fmt(result.scrapPct, 1)}%`, baseWidth - 24, 57);
      ctx.textAlign = 'left';

      // Barra riepilogo barre utilizzate
      const summaryY = cleanProject ? 94 : 76;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(24, summaryY, baseWidth - 48, 36);

      ctx.fillStyle = '#ffffff';
      ctx.font = '600 12.5px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
      ctx.fillText(headerSummaryText, 36, summaryY + 23, baseWidth - 72);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
      ctx.fillText(
        cleanProject
          ? `${APP_NAME} · ${cleanProject} (continua)`
          : `${APP_NAME} — Piano Operativo di Taglio (continua)`,
        24,
        32
      );

      ctx.fillStyle = '#93c5fd';
      ctx.font = '600 12px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`Pagina ${pIdx + 1} di ${totalPages}`, baseWidth - 24, 32);
      ctx.textAlign = 'left';
    }

    // Schede diagrammi
    let cardY = currentHeaderHeight + 14;
    const cardW = baseWidth - 48;
    for (let cIdx = 0; cIdx < pageOps.length; cIdx++) {
      drawDiagramCard(ctx, pageOps[cIdx], 24, cardY, cardW, cardHeight);
      cardY += cardHeight + cardGap;
    }

    // Legenda + Piè di pagina
    ctx.fillStyle = '#64748b';
    ctx.font = '11px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `${APP_NAME} ${APP_VERSION_LABEL} · Verde: Taglio · Blu: Recupero · Rosso: Sfrido`,
      24,
      a4PageHeight - 16
    );
    ctx.textAlign = 'right';
    ctx.fillText(`Pagina ${pIdx + 1} / ${totalPages}`, baseWidth - 24, a4PageHeight - 16);
    ctx.textAlign = 'left';

    pageCanvases.push(pageCanvas);
  }

  return pageCanvases;
}

function renderA4PagesToDataUrls(
  operations: DiagramOperationItem[],
  result: OptimizationResult,
  projectName?: string
): string[] {
  return renderA4PagesToCanvases(operations, result, projectName).map(c =>
    c.toDataURL('image/png')
  );
}

function buildA4PdfBytes(pageImages: string[]): Uint8Array<ArrayBuffer> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  pageImages.forEach((imgData, idx) => {
    if (idx > 0) doc.addPage();
    doc.addImage(imgData, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  });

  return new Uint8Array(doc.output('arraybuffer'));
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/**
 * Genera ed esporta un'immagine grafica ad alta risoluzione (PNG)
 * dei Diagrammi Visivi del Piano di Taglio.
 */
export async function exportDiagramsAsPng(
  operations: DiagramOperationItem[],
  result: OptimizationResult,
  onToast: (msg: string) => void,
  projectName?: string
): Promise<void> {
  if (!operations || operations.length === 0) {
    onToast('Nessun diagramma disponibile da esportare');
    return;
  }

  const dpr = 2;
  const baseWidth = 960;
  const cardHeight = 114;
  const cleanProject = projectName?.trim() || '';
  const headerHeight = cleanProject ? 148 : 132;
  const footerHeight = 44;
  const baseHeight = headerHeight + operations.length * (cardHeight + 14) + footerHeight + 16;

  const canvas = document.createElement('canvas');
  canvas.width = baseWidth * dpr;
  canvas.height = baseHeight * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    onToast('Impossibile inizializzare il motore grafico');
    return;
  }

  ctx.scale(dpr, dpr);

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, baseWidth, baseHeight);

  ctx.fillStyle = '#0f2942';
  ctx.fillRect(0, 0, baseWidth, headerHeight);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(`${APP_NAME} — ${APP_VERSION_LABEL}`, 24, 36);

  ctx.fillStyle = '#93c5fd';
  ctx.font = '600 13px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText('Piano Operativo di Taglio · Diagrammi Visivi', 24, 57);

  if (cleanProject) {
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 13px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    ctx.fillText(`Commessa: ${cleanProject}`, 24, 78);
  }

  const dateStr = new Date().toLocaleDateString('it-IT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '12px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Generato il ${dateStr}`, baseWidth - 24, 36);
  ctx.fillText(`Resa ${fmt(Math.max(0, 100 - result.scrapPct), 1)}% · Sfrido ${fmt(result.scrapPct, 1)}%`, baseWidth - 24, 57);
  ctx.textAlign = 'left';

  const summaryY = cleanProject ? 94 : 76;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(24, summaryY, baseWidth - 48, 36);

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 12.5px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  const usedBarsList = (result.usedByLength || []).map(
    b => `n. ${intFmt(b.qty)} Ø ${b.diameter} da ${fmt(b.length / 100)} m`
  );
  ctx.fillText(`Barre utilizzate: ${usedBarsList.join('  |  ') || 'Nessuna'}`, 36, summaryY + 23, baseWidth - 72);

  let currentY = headerHeight + 16;
  const cardW = baseWidth - 48;
  for (let i = 0; i < operations.length; i++) {
    drawDiagramCard(ctx, operations[i], 24, currentY, cardW, cardHeight);
    currentY += cardHeight + 14;
  }

  ctx.fillStyle = '#64748b';
  ctx.font = '11px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `${APP_NAME} ${APP_VERSION_LABEL} · Verde: Taglio · Blu: Recupero · Rosso: Sfrido`,
    24,
    baseHeight - 16
  );

  canvas.toBlob(async blob => {
    if (!blob) {
      onToast('Errore nella creazione del file immagine');
      return;
    }
    const buffer = await blob.arrayBuffer();
    const fileName = buildExportFileName('diagrammi-piano-taglio', 'png', projectName);
    const mime = 'image/png';

    try {
      const saveRes = await saveWithPicker({
        name: fileName,
        content: new Uint8Array(buffer),
        type: mime,
        description: 'Immagine Diagrammi Visivi',
        extension: '.png',
      });
      if (saveRes.cancelled) return;
      if (saveRes.supported) {
        onToast('Immagine PNG esportata');
        return;
      }
    } catch (_) {}

    download(fileName, new Uint8Array(buffer), mime);
    onToast('Immagine PNG esportata');
  }, 'image/png');
}

/**
 * Scarica direttamente il documento PDF A4 dei Diagrammi Visivi tramite jsPDF
 * (ideale su smartphone, APK Android e condivisione rapida).
 */
export async function downloadDiagramsPdf(
  operations: DiagramOperationItem[],
  result: OptimizationResult,
  onToast: (msg: string) => void,
  projectName?: string
): Promise<void> {
  if (!operations || operations.length === 0) {
    onToast('Nessun diagramma disponibile da esportare');
    return;
  }

  try {
    const pageImages = renderA4PagesToDataUrls(operations, result, projectName);
    const pdfBytes = buildA4PdfBytes(pageImages);
    const fileName = buildExportFileName('piano-taglio', 'pdf', projectName);
    const mime = 'application/pdf';

    try {
      const saveRes = await saveWithPicker({
        name: fileName,
        content: pdfBytes,
        type: mime,
        description: 'Piano Operativo di Taglio PDF',
        extension: '.pdf',
      });
      if (saveRes.cancelled) return;
      if (saveRes.supported) {
        onToast('PDF scaricato');
        return;
      }
    } catch (_) {}

    download(fileName, pdfBytes, mime);
    onToast('PDF scaricato');
  } catch (e: any) {
    onToast(`Errore generazione PDF: ${e?.message || 'riprova'}`);
  }
}

async function shareOrDownloadPdfForPrint(
  pdfBytes: Uint8Array,
  docTitle: string,
  projectName: string | undefined,
  onToast: (msg: string) => void
): Promise<void> {
  const fileName = buildExportFileName('piano-taglio', 'pdf', projectName);
  const mime = 'application/pdf';
  const pdfCopy = new Uint8Array(pdfBytes.length);
  pdfCopy.set(pdfBytes);

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      const pdfFile = new File([pdfCopy.buffer], fileName, { type: mime });
      const canShare =
        typeof navigator.canShare !== 'function' ||
        navigator.canShare({ files: [pdfFile] });
      if (canShare) {
        await navigator.share({
          title: docTitle,
          files: [pdfFile],
        });
        return;
      }
    }
  } catch (err: any) {
    if (err?.name === 'AbortError') return;
  }

  try {
    const saveRes = await saveWithPicker({
      name: fileName,
      content: pdfCopy,
      type: mime,
      description: 'Piano Operativo di Taglio PDF',
      extension: '.pdf',
    });
    if (saveRes.cancelled) return;
    if (saveRes.supported) {
      onToast('PDF salvato: aprilo sul telefono e tocca Stampa');
      return;
    }
  } catch (_) {}

  download(fileName, pdfCopy, mime);
  onToast('PDF pronto: aprilo sul telefono e seleziona Stampa');
}

/**
 * Avvia la stampa nativa A4 ad alta definizione con strategia multi-piattaforma:
 * 1) APK Android (Capacitor): usa direttamente Android PrintManager (printPdf) per
 *    aprire lo spooler di stampa Android con tutte le stampanti Wi-Fi in rete.
 * 2) Browser desktop / Chrome Android: stampa sincrona dei <canvas> A4 nel gesture
 *    del clic (senza await) così Chrome mantiene l'attivazione utente.
 * 3) Fallback PWA/WebView Android: se window.print() viene ignorato silenziosamente,
 *    apre la condivisione nativa Android del PDF (da cui selezionare Stampa) o salva il PDF.
 */
export function exportDiagramsAsPdf(
  operations: DiagramOperationItem[],
  result: OptimizationResult,
  onToast: (msg: string) => void,
  projectName?: string
): void {
  if (!operations || operations.length === 0) {
    onToast('Nessun diagramma disponibile da stampare');
    return;
  }

  const pageCanvases = renderA4PagesToCanvases(operations, result, projectName);
  if (pageCanvases.length === 0) {
    onToast('Impossibile preparare le pagine di stampa');
    return;
  }

  const docTitle = projectName?.trim()
    ? `Piano di Taglio — ${projectName.trim()} (${APP_VERSION_LABEL})`
    : `Piano Operativo di Taglio — ${APP_VERSION_LABEL}`;

  const nativeSaver = (window as any)?.AndroidFileSaver;

  // Livello 1: APK Android con bridge nativo PrintManager
  if (nativeSaver && typeof nativeSaver.printPdf === 'function') {
    try {
      const pageImages = pageCanvases.map(c => c.toDataURL('image/png'));
      const pdfBytes = buildA4PdfBytes(pageImages);
      const base64Pdf = uint8ArrayToBase64(pdfBytes);
      const started = nativeSaver.printPdf(docTitle, base64Pdf);
      if (started) {
        return;
      }
    } catch (_) {
      // Prosegue verso il fallback
    }
  }

  // APK Android precedente (WebView senza printPdf): window.print() è ignorato su WebView
  if (nativeSaver && typeof nativeSaver.printPdf !== 'function') {
    try {
      const pageImages = pageCanvases.map(c => c.toDataURL('image/png'));
      const pdfBytes = buildA4PdfBytes(pageImages);
      void shareOrDownloadPdfForPrint(pdfBytes, docTitle, projectName, onToast);
      return;
    } catch (_) {}
  }

  // Livello 2: stampa sincrona nel documento principale con <canvas> già rasterizzati
  const PRINT_ROOT_ID = 'print-diagrams-root';
  const existing = document.getElementById(PRINT_ROOT_ID);
  if (existing) existing.remove();

  const printRoot = document.createElement('div');
  printRoot.id = PRINT_ROOT_ID;
  printRoot.className = 'print-diagrams-root';
  printRoot.setAttribute('aria-hidden', 'true');

  pageCanvases.forEach(canvas => {
    const pageDiv = document.createElement('div');
    pageDiv.className = 'print-diagram-page';
    pageDiv.appendChild(canvas);
    printRoot.appendChild(pageDiv);
  });

  document.body.appendChild(printRoot);

  const prevTitle = document.title;
  document.title = docTitle;
  document.body.classList.add('is-printing-diagrams');

  let isCleanedUp = false;
  let printDialogOpened = false;
  const mediaQuery =
    typeof window.matchMedia === 'function' ? window.matchMedia('print') : null;

  const onBeforePrint = () => {
    printDialogOpened = true;
  };

  const onWindowBlur = () => {
    printDialogOpened = true;
  };

  const onVisibilityChange = () => {
    if (document.hidden) printDialogOpened = true;
  };

  const cleanup = () => {
    if (isCleanedUp) return;
    isCleanedUp = true;
    window.removeEventListener('beforeprint', onBeforePrint);
    window.removeEventListener('afterprint', cleanup);
    window.removeEventListener('blur', onWindowBlur);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    if (mediaQuery) {
      try {
        mediaQuery.removeEventListener('change', onMediaChange);
      } catch (_) {}
    }
    document.body.classList.remove('is-printing-diagrams');
    document.title = prevTitle;
    if (printRoot.parentNode) {
      printRoot.parentNode.removeChild(printRoot);
    }
  };

  const onMediaChange = (e: MediaQueryListEvent) => {
    if (e.matches) {
      printDialogOpened = true;
    } else {
      cleanup();
    }
  };

  window.addEventListener('beforeprint', onBeforePrint);
  window.addEventListener('afterprint', cleanup, { once: true });
  window.addEventListener('blur', onWindowBlur, { once: true });
  document.addEventListener('visibilitychange', onVisibilityChange);
  if (mediaQuery) {
    try {
      mediaQuery.addEventListener('change', onMediaChange);
    } catch (_) {}
  }

  // Forza il reflow sincrono prima della stampa senza perdere il gesture utente
  void printRoot.offsetHeight;

  let printThrew = false;
  try {
    window.focus();
    window.print();
  } catch (_) {
    printThrew = true;
  }

  if (printThrew) {
    const pageImages = pageCanvases.map(c => c.toDataURL('image/png'));
    cleanup();
    try {
      const pdfBytes = buildA4PdfBytes(pageImages);
      void shareOrDownloadPdfForPrint(pdfBytes, docTitle, projectName, onToast);
    } catch (_) {
      onToast('Impossibile aprire la finestra di stampa su questo dispositivo');
    }
    return;
  }

  // Livello 3: su alcuni browser/PWA Android window.print() non lancia eccezioni ma viene ignorato.
  // Se dopo 600ms nessun evento di stampa/focus è scattato, propone il PDF tramite condivisione Android.
  const isMobileUa =
    typeof navigator !== 'undefined' &&
    /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent);

  if (isMobileUa) {
    window.setTimeout(() => {
      if (isCleanedUp || printDialogOpened || document.hidden || !document.hasFocus()) {
        return;
      }
      const pageImages = pageCanvases.map(c => c.toDataURL('image/png'));
      cleanup();
      try {
        const pdfBytes = buildA4PdfBytes(pageImages);
        void shareOrDownloadPdfForPrint(pdfBytes, docTitle, projectName, onToast);
      } catch (_) {
        onToast('Usa "Scarica PDF" e stampa il file dal visualizzatore del telefono');
      }
    }, 600);
  }

  window.setTimeout(cleanup, 60000);
}
