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

function renderA4PagesToDataUrls(
  operations: DiagramOperationItem[],
  result: OptimizationResult,
  projectName?: string
): string[] {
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

  const pageImages: string[] = [];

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

    pageImages.push(pageCanvas.toDataURL('image/png'));
  }

  return pageImages;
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
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    pageImages.forEach((imgData, idx) => {
      if (idx > 0) doc.addPage();
      doc.addImage(imgData, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
    });

    const pdfArrayBuffer = doc.output('arraybuffer');
    const fileName = buildExportFileName('piano-taglio', 'pdf', projectName);
    const mime = 'application/pdf';

    try {
      const saveRes = await saveWithPicker({
        name: fileName,
        content: new Uint8Array(pdfArrayBuffer),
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

    download(fileName, new Uint8Array(pdfArrayBuffer), mime);
    onToast('PDF scaricato');
  } catch (e: any) {
    onToast(`Errore generazione PDF: ${e?.message || 'riprova'}`);
  }
}

/**
 * Apre la finestra di stampa A4 ad alta definizione (senza generare un jsPDF superfluo).
 */
export async function exportDiagramsAsPdf(
  operations: DiagramOperationItem[],
  result: OptimizationResult,
  onToast: (msg: string) => void,
  projectName?: string
): Promise<void> {
  if (!operations || operations.length === 0) {
    onToast('Nessun diagramma disponibile da stampare');
    return;
  }

  const pageImages = renderA4PagesToDataUrls(operations, result, projectName);

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('title', 'Stampa Piano Operativo di Taglio');
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentWindow?.document;
  if (!iframeDoc) {
    window.print();
    return;
  }

  const docTitle = projectName?.trim()
    ? `Piano di Taglio — ${projectName.trim()} (${APP_VERSION_LABEL})`
    : `Piano Operativo di Taglio — ${APP_VERSION_LABEL}`;

  iframeDoc.open();
  iframeDoc.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${docTitle.replace(/[<>]/g, '')}</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body { margin: 0; padding: 0; background: #ffffff; }
    .print-page { width: 100%; height: 100vh; page-break-after: always; break-after: page; display: flex; align-items: center; justify-content: center; }
    .print-page:last-child { page-break-after: avoid; break-after: avoid; }
    img { width: 100%; height: 100%; object-fit: contain; display: block; }
  </style>
</head>
<body>
  ${pageImages.map((src, i) => `<div class="print-page"><img src="${src}" alt="Pagina ${i + 1}" /></div>`).join('')}
  <script>
    window.addEventListener('afterprint', function() {
      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: 'print-completed' }, '*');
        }
      } catch (e) {}
    });
  </script>
</body>
</html>`);
  iframeDoc.close();

  const images = iframeDoc.getElementsByTagName('img');
  let loaded = 0;
  const triggerPrint = () => {
    let isCleanedUp = false;
    const cleanup = () => {
      if (isCleanedUp) return;
      isCleanedUp = true;
      try {
        window.removeEventListener('message', onMessage);
        window.removeEventListener('focus', onParentFocus);
        window.removeEventListener('afterprint', cleanup);
      } catch (_) {}
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
      try {
        window.focus();
      } catch (_) {}
    };

    const onMessage = (ev: MessageEvent) => {
      if (ev.data?.type === 'print-completed') cleanup();
    };
    const onParentFocus = () => {
      setTimeout(cleanup, 250);
    };

    window.addEventListener('message', onMessage);
    window.addEventListener('afterprint', cleanup, { once: true });
    window.addEventListener('focus', onParentFocus, { once: true });

    if (iframe.contentWindow) {
      try {
        iframe.contentWindow.onafterprint = cleanup;
        iframe.contentWindow.addEventListener('afterprint', cleanup);
      } catch (_) {}
    }

    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch (_) {
      window.print();
    } finally {
      setTimeout(cleanup, 45000);
    }
  };

  if (images.length === 0) {
    triggerPrint();
  } else {
    for (let i = 0; i < images.length; i++) {
      if (images[i].complete) {
        loaded++;
        if (loaded === images.length) triggerPrint();
      } else {
        images[i].onload = () => {
          loaded++;
          if (loaded === images.length) triggerPrint();
        };
        images[i].onerror = () => {
          loaded++;
          if (loaded === images.length) triggerPrint();
        };
      }
    }
  }
}
