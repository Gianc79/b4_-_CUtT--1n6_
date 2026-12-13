import { MasterRow, OptimizationDataSnapshot } from '../types';
import {
  DEFAULT_STEEL_SPECIFIC_WEIGHT,
  MAX_STEEL_SPECIFIC_WEIGHT,
  MIN_STEEL_SPECIFIC_WEIGHT,
} from './constants';

export function newId(): string {
  return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function blankMaster(): MasterRow {
  return { id: newId(), diameter: '', qty: '', length: '' };
}

export function isBlankMaster(row: MasterRow): boolean {
  return !String(row.diameter ?? '').trim() && !String(row.qty ?? '').trim() && !String(row.length ?? '').trim();
}

export function round2(value: number): number {
  if (!Number.isFinite(value)) return value;
  const rounded = Math.round((value + Number.EPSILON * Math.sign(value || 1)) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function snapFloatingNoiseToInteger(value: number): number {
  if (!Number.isFinite(value)) return value;
  const nearest = Math.round(value);
  const tolerance = Number.EPSILON * Math.max(1, Math.abs(value)) * 2;
  return Math.abs(value - nearest) <= tolerance ? (Object.is(nearest, -0) ? 0 : nearest) : value;
}

export function inputNumber(value: unknown): number | null {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const raw = typeof value === 'number' ? value : Number(String(value).trim().replace(',', '.'));
  return Number.isFinite(raw) ? snapFloatingNoiseToInteger(raw) : null;
}

export function normalizeFieldValue(value: unknown): string {
  if (value === null || value === undefined || String(value).trim() === '') return '';
  const raw = String(value).trim();
  const numeric = inputNumber(value);
  return Number.isFinite(numeric) ? String(numeric) : raw;
}

export function valNumber(value: unknown): number | null {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const v = Number(String(value).trim().replace(',', '.'));
  return Number.isFinite(v) ? round2(v) : null;
}

export function n(value: unknown): number {
  const v = valNumber(value);
  return v === null ? NaN : v;
}

export function validDiameter(d: number | null): boolean {
  return d !== null && Number.isInteger(d) && d >= 6 && d <= 40 && d % 2 === 0;
}

export function parseSteelSpecificWeightInput(raw: string): number | null {
  let text = String(raw ?? '').trim().replace(/[\s\u00a0\u202f\u2009]/g, '');
  if (!text) return null;
  if (!/^\d[\d.,]*$/.test(text)) return null;

  const commaCount = (text.match(/,/g) || []).length;
  const dotCount = (text.match(/\./g) || []).length;

  if (commaCount > 0 && dotCount > 0) {
    if (text.lastIndexOf(',') > text.lastIndexOf('.')) {
      text = text.replace(/\./g, '').replace(/,/g, '.');
    } else {
      text = text.replace(/,/g, '');
    }
  } else if (commaCount > 0) {
    if (/^\d{1,3}(,\d{3})+$/.test(text)) {
      text = text.replace(/,/g, '');
    } else {
      text = text.replace(/,/g, '.');
    }
  } else if (dotCount > 0) {
    if (/^\d{1,3}(\.\d{3})+$/.test(text)) {
      text = text.replace(/\./g, '');
    }
  }

  const parsed = Number(text);
  if (
    !Number.isFinite(parsed) ||
    parsed < MIN_STEEL_SPECIFIC_WEIGHT ||
    parsed > MAX_STEEL_SPECIFIC_WEIGHT
  ) {
    return null;
  }
  return round2(parsed);
}

export function sanitizeSteelSpecificWeight(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) &&
      value >= MIN_STEEL_SPECIFIC_WEIGHT &&
      value <= MAX_STEEL_SPECIFIC_WEIGHT
      ? round2(value)
      : DEFAULT_STEEL_SPECIFIC_WEIGHT;
  }
  if (typeof value === 'string') {
    return parseSteelSpecificWeightInput(value) ?? DEFAULT_STEEL_SPECIFIC_WEIGHT;
  }
  return DEFAULT_STEEL_SPECIFIC_WEIGHT;
}

export function formatSteelSpecificWeight(value: number): string {
  const safe = sanitizeSteelSpecificWeight(value);
  if (Number.isInteger(safe)) return intFmt(safe);
  return fmt(safe, 2).replace(/,00$/, '').replace(/(,\d)0$/, '$1');
}

export function unitWeight(
  dia: number | string | null,
  specificWeight: number = DEFAULT_STEEL_SPECIFIC_WEIGHT
): number {
  const d = n(dia);
  const rho =
    Number.isFinite(specificWeight) && specificWeight > 0
      ? specificWeight
      : DEFAULT_STEEL_SPECIFIC_WEIGHT;
  return Number.isFinite(d) && d > 0 ? Math.PI * Math.pow(d / 2000, 2) * rho : 0;
}

export function fmt(value: number | string | null | undefined, digits: number = 2): string {
  if (value === null || value === undefined || value === '') return '—';
  const num = typeof value === 'number' ? value : Number(String(value).trim().replace(',', '.'));
  if (!Number.isFinite(num)) return '—';
  const parts = num.toFixed(digits).split('.');
  const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return digits > 0 ? `${intPart},${parts[1]}` : intPart;
}

export function intFmt(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '0';
  const num = typeof value === 'number' ? Math.round(value) : Math.round(Number(String(value).trim().replace(',', '.')));
  if (!Number.isFinite(num)) return '0';
  return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function escapeHtml(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c] || c));
}

export function resultKey(diameter: number | string, length: number | string): string {
  return `${Number(diameter)}|${Number(length)}`;
}

export function validMasterRows(rows: MasterRow[]): MasterRow[] {
  return rows.filter(r => {
    const q = inputNumber(r.qty);
    const l = inputNumber(r.length);
    const d = inputNumber(r.diameter);
    return Number.isInteger(q) && q! > 0 && q! <= 10000 && Number.isInteger(l) && l! > 0 && l! <= 1200 && validDiameter(d);
  });
}

export function masterStats(
  rows: MasterRow[],
  specificWeight: number = DEFAULT_STEEL_SPECIFIC_WEIGHT
): { totalQty: number; totalMeters: number; totalWeight: number } {
  let totalQty = 0;
  let totalMeters = 0;
  let totalWeight = 0;
  for (const r of validMasterRows(rows)) {
    const q = inputNumber(r.qty)!;
    const len = inputNumber(r.length)!;
    const dia = inputNumber(r.diameter)!;
    totalQty += q;
    totalMeters += (q * len) / 100;
    totalWeight += (q * len / 100) * unitWeight(dia, specificWeight);
  }
  return { totalQty, totalMeters, totalWeight };
}

export function masterRowsFingerprint(rows: MasterRow[]): string {
  const totals = new Map<string, number>();
  for (const r of validMasterRows(rows)) {
    const d = inputNumber(r.diameter)!;
    const l = inputNumber(r.length)!;
    const q = inputNumber(r.qty)!;
    const key = `${d}:${l}`;
    totals.set(key, (totals.get(key) || 0) + q);
  }
  return Array.from(totals.entries())
    .sort((a, b) => {
      const [dA, lA] = a[0].split(':').map(Number);
      const [dB, lB] = b[0].split(':').map(Number);
      return dA !== dB ? dA - dB : lA - lB;
    })
    .map(([k, q]) => `${k}=${q}`)
    .join(';');
}

export function buildOptimizationDataSnapshot(
  stockDetail: MasterRow[],
  demandDetail: MasterRow[],
  steelSpecificWeight: number = DEFAULT_STEEL_SPECIFIC_WEIGHT
): OptimizationDataSnapshot {
  return {
    stock: masterRowsFingerprint(stockDetail),
    demand: masterRowsFingerprint(demandDetail),
    steelSpecificWeight: sanitizeSteelSpecificWeight(steelSpecificWeight),
  };
}
