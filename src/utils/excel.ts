import * as XLSX from 'xlsx';
import { MasterRow, OptimizationResult } from '../types';
import {
  inputNumber,
  newId,
  round2,
  snapFloatingNoiseToInteger,
  validDiameter,
  validMasterRows,
  resultKey,
  fmt,
  unitWeight,
} from './math';
import { buildOperationalPlan } from './optimizer';
import { download, saveWithPicker } from './storage';
import { buildExportFileName } from './constants';
import { buildMasterTableXlsx } from './xlsxTableBuilder';

export function parseExcelNumber(value: unknown, field = 'number'): number | null {
  const normalizeIntegerNoise = (num: number | null) =>
    num !== null && Number.isFinite(num) ? snapFloatingNoiseToInteger(num) : null;

  if (typeof value === 'number') return normalizeIntegerNoise(value);
  if (value === null || value === undefined) return null;
  let text = String(value).trim().replace(/[\s\u00a0\u202f\u2009]/g, '');
  if (!text) return null;
  if (!/^[-+]?\d[\d.,]*$/.test(text)) return null;

  const isValidCandidate = (num: number | null): boolean => {
    num = normalizeIntegerNoise(num);
    if (num === null || !Number.isFinite(num)) return false;
    if (field === 'diameter') return validDiameter(num);
    if (field === 'qty') return Number.isInteger(num) && num >= 1 && num <= 10000;
    if (field === 'length') return Number.isInteger(num) && num >= 1 && num <= 1200;
    return true;
  };

  const commaCount = (text.match(/,/g) || []).length;
  const dotCount = (text.match(/\./g) || []).length;

  if (commaCount + dotCount === 1) {
    const sep = commaCount === 1 ? ',' : '.';
    const pattern = sep === ',' ? /^[-+]?\d{1,3},\d{3}$/ : /^[-+]?\d{1,3}\.\d{3}$/;
    if (pattern.test(text)) {
      const decimal = normalizeIntegerNoise(Number(text.replace(sep, '.')));
      const grouped = normalizeIntegerNoise(Number(text.replace(sep, '')));
      const decimalOK = isValidCandidate(decimal);
      const groupedOK = isValidCandidate(grouped);
      if (decimalOK && !groupedOK) return decimal;
      if (groupedOK && !decimalOK) return grouped;
      if (decimalOK && groupedOK) return sep === ',' ? decimal : grouped;
    }
  }

  const comma = text.lastIndexOf(',');
  const dot = text.lastIndexOf('.');
  if (comma >= 0 && dot >= 0) {
    if (comma > dot) text = text.replace(/\./g, '').replace(/,/g, '.');
    else text = text.replace(/,/g, '');
  } else if (comma >= 0) {
    if (/^[-+]?\d{1,3}(,\d{3})+$/.test(text) && !/,0+$/.test(text)) text = text.replace(/,/g, '');
    else text = text.replace(/,/g, '.');
  } else if (dot >= 0) {
    if (/^[-+]?\d{1,3}(\.\d{3})+$/.test(text)) text = text.replace(/\./g, '');
  }
  return normalizeIntegerNoise(Number(text));
}

export function excelHeaderMap(header: any[]): { diameter: number; qty: number; length: number } {
  const normalize = (value: unknown) =>
    String(value ?? '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ø/g, ' diametro ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const names = header.map(normalize);
  // Esclude esplicitamente eventuali colonne Peso/Weight/kg: il peso viene sempre calcolato dall'app
  const isWeightHeader = (h: string) => /\b(peso|weight|kg|massa)\b/.test(h);
  const diameter = names.findIndex(
    (h, i) =>
      !isWeightHeader(h) &&
      (h.includes('diam') || String(header[i] ?? '').includes('Ø') || String(header[i] ?? '').includes('ø'))
  );
  const qty = names.findIndex(
    h => !isWeightHeader(h) && /\b(nr|n|numero|barre|pezzi|quantita|qty|qta)\b/.test(h)
  );
  const length = names.findIndex(
    h => !isWeightHeader(h) && (h.includes('lunghezza') || h.includes('length') || h.includes('cm') || h === 'l')
  );
  return { diameter, qty, length };
}

/**
 * Analizza testo copiato da Excel / Google Fogli / CSV (separato da tab, punto e virgola o spazi)
 * e restituisce le righe MasterRow aggregate per (diametro, lunghezza).
 */
export function parseClipboardRows(text: string): MasterRow[] {
  const rawLines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);

  if (!rawLines.length) {
    throw new Error('Gli appunti non contengono righe da importare.');
  }

  const splitLine = (line: string): string[] => {
    if (line.includes('\t')) return line.split('\t').map(c => c.trim());
    if (line.includes(';')) return line.split(';').map(c => c.trim());
    if (line.includes(',')) {
      const parts = line.split(',').map(c => c.trim());
      if (parts.length >= 3) return parts;
    }
    return line.split(/\s+/).map(c => c.trim());
  };

  const matrix = rawLines.map(splitLine);
  let start = 0;
  let map = { diameter: 0, qty: 1, length: 2 };

  const headerCandidate = excelHeaderMap(matrix[0]);
  if (headerCandidate.diameter >= 0 && headerCandidate.qty >= 0 && headerCandidate.length >= 0) {
    map = headerCandidate;
    start = 1;
  } else if (
    headerCandidate.diameter >= 0 ||
    headerCandidate.qty >= 0 ||
    headerCandidate.length >= 0
  ) {
    start = 1;
  }

  const output: MasterRow[] = [];
  const groupedIndexByKey = new Map<string, number>();

  for (let i = start; i < matrix.length; i++) {
    const cells = matrix[i];
    if (cells.length < 3) {
      throw new Error(
        `Riga ${i + 1}: sono richieste almeno 3 colonne (Diametro [mm], Numero [nr], Lunghezza [cm]).`
      );
    }
    const cleanDiaCell = String(cells[map.diameter] ?? '').replace(/[Øø]/g, '').replace(/mm/gi, '').trim();
    const cleanLenCell = String(cells[map.length] ?? '').replace(/cm/gi, '').trim();

    const d = parseExcelNumber(cleanDiaCell, 'diameter');
    const q = parseExcelNumber(cells[map.qty], 'qty');
    const l = parseExcelNumber(cleanLenCell, 'length');

    if (
      !validDiameter(d) ||
      !Number.isInteger(q) ||
      q! < 1 ||
      q! > 10000 ||
      !Number.isInteger(l) ||
      l! < 1 ||
      l! > 1200
    ) {
      throw new Error(
        `Errore alla riga ${i + 1}: il Diametro deve essere pari tra 6 e 40 mm, il Numero intero da 1 a 10.000 e la Lunghezza intera da 1 a 1.200 cm.`
      );
    }

    const key = `${d}_${l}`;
    const existingIndex = groupedIndexByKey.get(key);
    if (existingIndex !== undefined) {
      const existing = output[existingIndex];
      existing.qty = String((inputNumber(existing.qty) || 0) + q!);
    } else {
      groupedIndexByKey.set(key, output.length);
      output.push({ id: newId(), diameter: String(d), qty: String(q), length: String(l) });
    }
  }

  if (!output.length) {
    throw new Error('Nessun record valido trovato nei dati incollati.');
  }

  return output;
}

export async function parseMasterXls(file: File): Promise<MasterRow[]> {
  const bytes = await file.arrayBuffer();
  const workbook = XLSX.read(bytes, { type: 'array', cellDates: false });
  if (!workbook.SheetNames || !workbook.SheetNames.length) {
    throw new Error('Il file Excel non contiene fogli di lavoro.');
  }
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!sheet) throw new Error('Il primo foglio del file Excel non è leggibile.');

  const rows = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1, defval: '', raw: true, blankrows: true });
  if (!rows.length) throw new Error('Il foglio Excel è vuoto.');

  const isEmptyRow = (row: any) => !Array.isArray(row) || !row.some(value => String(value ?? '').trim());
  const baseRow = sheet['!ref'] && XLSX.utils.decode_range ? XLSX.utils.decode_range(sheet['!ref']).s.r : 0;
  const firstNonEmpty = rows.findIndex(row => !isEmptyRow(row));
  if (firstNonEmpty < 0) throw new Error('Il foglio Excel è vuoto.');

  let headerIndex = -1;
  let map: { diameter: number; qty: number; length: number } | null = null;
  const headerSearchLimit = Math.min(rows.length, firstNonEmpty + 20);
  for (let i = firstNonEmpty; i < headerSearchLimit; i++) {
    if (isEmptyRow(rows[i])) continue;
    const candidate = excelHeaderMap(rows[i]);
    if (candidate.diameter >= 0 && candidate.qty >= 0 && candidate.length >= 0) {
      headerIndex = i;
      map = candidate;
      break;
    }
  }

  let start: number;
  if (headerIndex >= 0 && map) {
    start = headerIndex + 1;
  } else {
    const firstMap = excelHeaderMap(rows[firstNonEmpty]);
    if (firstMap.diameter >= 0 || firstMap.qty >= 0 || firstMap.length >= 0) {
      throw new Error('Intestazioni Excel non riconosciute. Sono richieste le colonne Diametro [mm], Nr. e L [cm].');
    }
    map = { diameter: 0, qty: 1, length: 2 };
    start = firstNonEmpty;
  }

  const activeMap = map;
  const output: MasterRow[] = [];
  const groupedIndexByKey = new Map<string, number>();

  for (let i = start; i < rows.length; i++) {
    const cells = rows[i];
    if ([cells[activeMap.diameter], cells[activeMap.qty], cells[activeMap.length]].every(value => String(value ?? '').trim() === '')) {
      continue;
    }
    const d = parseExcelNumber(cells[activeMap.diameter], 'diameter');
    const q = parseExcelNumber(cells[activeMap.qty], 'qty');
    const l = parseExcelNumber(cells[activeMap.length], 'length');

    if (!validDiameter(d) || !Number.isInteger(q) || q! < 1 || q! > 10000 || !Number.isInteger(l) || l! < 1 || l! > 1200) {
      const excelRow = baseRow + i + 1;
      throw new Error(
        `E' stato riscontrato un errore nella riga ${excelRow}: il [Diametro] deve essere un numero pari compreso tra 6 e 40, la [Quantità] un numero intero da 1 a 10.000 e la [Lunghezza] un numero intero da 1 a 1.200. Non sono ammessi valori vuoti né uguali a zero.`
      );
    }

    const key = `${d}_${l}`;
    const existingIndex = groupedIndexByKey.get(key);
    if (existingIndex !== undefined) {
      const existing = output[existingIndex];
      const newQty = (inputNumber(existing.qty) || 0) + q!;
      existing.qty = String(newQty);
    } else {
      groupedIndexByKey.set(key, output.length);
      output.push({ id: newId(), diameter: String(d), qty: String(q), length: String(l) });
    }
  }

  if (!output.length) throw new Error('Il foglio Excel non contiene record validi da importare.');
  return output;
}

export async function exportMasterXls(
  rowsData: MasterRow[],
  labelName: 'giacenza' | 'richiesta',
  onToast: (msg: string) => void,
  projectName?: string
) {
  try {
    const validRows = validMasterRows(rowsData);
    if (!validRows.length) {
      onToast(
        `Nessun dato valido in ${labelName === 'giacenza' ? 'Giacenza' : 'Richiesta'} da esportare`
      );
      return;
    }

    const content = buildMasterTableXlsx(validRows, labelName);
    const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const fileName = buildExportFileName(labelName, 'xlsx', projectName);

    const pickerResult = await saveWithPicker({
      name: fileName,
      content,
      type: mime,
      description: `Esportazione Excel ${labelName}`,
      extension: '.xlsx',
    });
    if (pickerResult.cancelled) return;
    if (pickerResult.supported) {
      onToast(`${labelName === 'giacenza' ? 'Giacenza' : 'Richiesta'} esportata`);
      return;
    }

    const dlStatus = await download(fileName, content, mime);
    if (dlStatus === 'saved') {
      onToast(`${labelName === 'giacenza' ? 'Giacenza' : 'Richiesta'} esportata`);
    }
  } catch (e: any) {
    onToast(`Errore esportazione Excel: ${e?.message || 'impossibile creare il file'}`);
  }
}

export type TableExportFormat = 'xlsx' | 'json' | 'csv';

const STEEL_SPECIFIC_WEIGHT_KG_M3 = 7850;

function calcMasterRowWeightKg(diameterMm: number, qty: number, lengthCm: number): number {
  return Math.PI * Math.pow(diameterMm / 2000, 2) * STEEL_SPECIFIC_WEIGHT_KG_M3 * qty * (lengthCm / 100);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[";\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportMasterJson(
  rowsData: MasterRow[],
  labelName: 'giacenza' | 'richiesta',
  onToast: (msg: string) => void,
  projectName?: string
) {
  try {
    const validRows = validMasterRows(rowsData);
    const labelTitle = labelName === 'giacenza' ? 'Giacenza' : 'Richiesta';
    if (!validRows.length) {
      onToast(`Nessun dato valido in ${labelTitle} da esportare`);
      return;
    }

    const records = validRows.map(r => {
      const diameterMm = inputNumber(r.diameter)!;
      const qty = inputNumber(r.qty)!;
      const lengthCm = inputNumber(r.length)!;
      const weightKg = round2(calcMasterRowWeightKg(diameterMm, qty, lengthCm));

      return {
        'Diametro [mm]': diameterMm,
        'Numero [nr]': qty,
        'Lunghezza [cm]': lengthCm,
        'Peso [kg]': weightKg,
      };
    });

    const content = JSON.stringify(records, null, 2);
    const mime = 'application/json;charset=utf-8';
    const fileName = buildExportFileName(labelName, 'json', projectName);

    const pickerResult = await saveWithPicker({
      name: fileName,
      content,
      type: mime,
      description: `Esportazione JSON ${labelTitle}`,
      extension: '.json',
    });
    if (pickerResult.cancelled) return;
    if (pickerResult.supported) {
      onToast(`${labelTitle} esportata in JSON`);
      return;
    }

    const dlStatus = await download(fileName, content, mime);
    if (dlStatus === 'saved') {
      onToast(`${labelTitle} esportata in JSON`);
    }
  } catch (e: any) {
    onToast(`Errore esportazione JSON: ${e?.message || 'impossibile creare il file'}`);
  }
}

export async function exportMasterCsv(
  rowsData: MasterRow[],
  labelName: 'giacenza' | 'richiesta',
  onToast: (msg: string) => void,
  projectName?: string
) {
  try {
    const validRows = validMasterRows(rowsData);
    const labelTitle = labelName === 'giacenza' ? 'Giacenza' : 'Richiesta';
    if (!validRows.length) {
      onToast(`Nessun dato valido in ${labelTitle} da esportare`);
      return;
    }

    const headerLine = ['Diametro [mm]', 'Numero [nr]', 'Lunghezza [cm]', 'Peso [kg]']
      .map(escapeCsvCell)
      .join(';');

    const dataLines = validRows.map(r => {
      const diameterMm = inputNumber(r.diameter)!;
      const qty = inputNumber(r.qty)!;
      const lengthCm = inputNumber(r.length)!;
      const weightKg = round2(calcMasterRowWeightKg(diameterMm, qty, lengthCm));
      const formattedWeight = weightKg.toFixed(2).replace('.', ',');
      return [diameterMm, qty, lengthCm, formattedWeight].map(escapeCsvCell).join(';');
    });

    const content = '\uFEFF' + [headerLine, ...dataLines].join('\r\n') + '\r\n';
    const mime = 'text/csv;charset=utf-8';
    const fileName = buildExportFileName(labelName, 'csv', projectName);

    const pickerResult = await saveWithPicker({
      name: fileName,
      content,
      type: mime,
      description: `Esportazione CSV ${labelTitle}`,
      extension: '.csv',
    });
    if (pickerResult.cancelled) return;
    if (pickerResult.supported) {
      onToast(`${labelTitle} esportata in CSV`);
      return;
    }

    const dlStatus = await download(fileName, content, mime);
    if (dlStatus === 'saved') {
      onToast(`${labelTitle} esportata in CSV`);
    }
  } catch (e: any) {
    onToast(`Errore esportazione CSV: ${e?.message || 'impossibile creare il file'}`);
  }
}

export async function exportMasterTable(
  rowsData: MasterRow[],
  labelName: 'giacenza' | 'richiesta',
  format: TableExportFormat,
  onToast: (msg: string) => void,
  projectName?: string
) {
  if (format === 'json') {
    await exportMasterJson(rowsData, labelName, onToast, projectName);
    return;
  }
  if (format === 'csv') {
    await exportMasterCsv(rowsData, labelName, onToast, projectName);
    return;
  }
  await exportMasterXls(rowsData, labelName, onToast, projectName);
}

export async function exportPlanXls(
  result: OptimizationResult | null,
  onToast: (msg: string) => void,
  projectName?: string
) {
  if (!result) {
    onToast('Nessun piano disponibile da esportare');
    return;
  }
  try {
    const { cuts, rows: operations } = buildOperationalPlan(result);
    const headers = [
      'ID\n[n]',
      'Ø\n[mm]',
      'N. barre\n[n]',
      'Barra\n[m]',
      'Recupero\n[m]',
      'Scarto\n[m]',
      ...cuts.map(d => `Taglio Ø ${d.diameter}\n${fmt(d.length / 100)} m`),
      'Peso\n[kg]',
    ];
    const rows: (string | number)[][] = [headers];

    for (const p of operations) {
      const allocatedWeight = (p.barUnits / 100) * unitWeight(p.diameter) * p.barCount;
      rows.push(
        [
          Number(p.barId),
          p.diameter,
          p.barCount,
          round2(p.barUnits / 100),
          round2(p.recoveryUnits / 100),
          round2(p.scrapUnits / 100),
          ...cuts.map(d => (p.cutKey === resultKey(d.diameter, d.length) ? p.cutCount : 0)),
          round2(allocatedWeight),
        ].map(value => (typeof value === 'number' ? round2(value) : value))
      );
    }

    if (rows.length === 1) {
      throw new Error('Il Piano di taglio non contiene operazioni da esportare.');
    }

    const worksheet = XLSX.utils.aoa_to_sheet(rows);
    worksheet['!cols'] = headers.map(() => ({ wch: 13 }));
    worksheet['!rows'] = [
      { hpt: 32 },
      ...operations.map(() => ({ hpt: 20 })),
    ];

    for (let c = 0; c < headers.length; c++) {
      const headerCell = worksheet[XLSX.utils.encode_cell({ r: 0, c })];
      if (headerCell) {
        (headerCell as any).s = {
          alignment: { wrapText: true, vertical: 'center', horizontal: 'center' },
          font: { bold: true },
        };
      }
    }

    const dataRowCount = operations.length;
    for (let r = 1; r <= dataRowCount; r++) {
      for (const c of [0, 1, 2]) {
        const cell = worksheet[XLSX.utils.encode_cell({ r, c })];
        if (cell) cell.z = '0';
      }
      for (const c of [3, 4, 5]) {
        const cell = worksheet[XLSX.utils.encode_cell({ r, c })];
        if (cell) cell.z = '0.00';
      }
      for (let i = 0; i < cuts.length; i++) {
        const cell = worksheet[XLSX.utils.encode_cell({ r, c: 6 + i })];
        if (cell) cell.z = '0';
      }
      const pesoCell = worksheet[XLSX.utils.encode_cell({ r, c: 6 + cuts.length })];
      if (pesoCell) pesoCell.z = '0.00';
    }

    const workbook = XLSX.utils.book_new();
    const sheetTitle = projectName?.trim()
      ? `Piano ${projectName.trim()}`.slice(0, 31)
      : 'Piano di taglio';
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetTitle);
    const rawArray = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const content = new Uint8Array(rawArray);
    const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const fileName = buildExportFileName('piano-taglio', 'xlsx', projectName);

    const saveRes = await saveWithPicker({
      name: fileName,
      content,
      type: mime,
      description: 'Piano di taglio Excel',
      extension: '.xlsx',
    });
    if (saveRes.cancelled) return;
    if (saveRes.supported) {
      onToast('Piano esportato in Excel');
      return;
    }

    const dlStatus = await download(fileName, content, mime);
    if (dlStatus === 'saved') {
      onToast('Piano esportato in Excel');
    }
  } catch (e: any) {
    onToast(`Errore esportazione piano: ${e?.message || 'impossibile creare il file'}`);
  }
}
