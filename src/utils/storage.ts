import { AppState, MasterRow, OptimizationDataSnapshot, ThemeMode } from '../types';
import {
  blankMaster,
  buildOptimizationDataSnapshot,
  newId,
  normalizeFieldValue,
  sanitizeSteelSpecificWeight,
  valNumber,
} from './math';
import { normalizeResultRows } from './optimizer';
import {
  buildExportFileName,
  DEFAULT_STEEL_SPECIFIC_WEIGHT,
  MAX_PROJECT_NAME_LENGTH,
} from './constants';

export const STORE_KEY = 'barreCA.app.v1';
export const THEME_KEY = 'barreCA.theme.v2';
export const SCHEMA_VERSION = 4;

export function loadTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    // ignore storage access errors
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore storage access errors
  }
}

function oldLengthInMeters(row: Record<string, unknown>): number {
  const segs = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6']
    .map(k => valNumber(row[k]))
    .filter((v): v is number => v !== null && v > 0);
  return segs.length ? segs.reduce((a, b) => a + b, 0) : Math.max(0, valNumber(row.synth) || 0);
}

function migrateOldState(d: Record<string, unknown>): AppState {
  const fallback = String(d.diameter ?? '');
  const convertQuick = (rows: unknown): MasterRow[] =>
    Array.isArray(rows) && rows.length
      ? rows.map(r => ({
          id: r.id || newId(),
          diameter: String(r.diameter ?? fallback),
          qty: String(r.qty ?? ''),
          length:
            r.length === '' || r.length === null || r.length === undefined
              ? ''
              : String(Math.round((valNumber(r.length) || 0) * 100)),
        }))
      : [blankMaster()];

  const convertMaster = (rows: unknown): MasterRow[] =>
    Array.isArray(rows) && rows.length
      ? rows
          .map(r => ({
            id: r.id || newId(),
            diameter: String(r.diameter ?? ''),
            qty: String(r.qty ?? ''),
            length: String(Math.round(oldLengthInMeters(r) * 100)),
          }))
          .map(r => ({ ...r, length: r.length === '0' ? '' : r.length }))
      : [blankMaster()];

  const stock = Array.isArray(d.stockDetail) && d.stockDetail.length ? convertMaster(d.stockDetail) : convertQuick(d.quickStock);
  const demand = Array.isArray(d.demandDetail) && d.demandDetail.length ? convertMaster(d.demandDetail) : convertQuick(d.quickDemand);
  return {
    schemaVersion: SCHEMA_VERSION,
    projectName: '',
    steelSpecificWeight: DEFAULT_STEEL_SPECIFIC_WEIGHT,
    stockDetail: stock,
    demandDetail: demand,
    result: null,
    completedOperationKeys: [],
    postOptimizationSnapshot: null,
  };
}

function normalizeSnapshot(
  raw: unknown,
  stockDetail: MasterRow[],
  demandDetail: MasterRow[],
  steelSpecificWeight: number,
  hasResult: boolean
): OptimizationDataSnapshot | null {
  if (!hasResult) return null;
  if (
    raw &&
    typeof raw === 'object' &&
    typeof (raw as Record<string, unknown>).stock === 'string' &&
    typeof (raw as Record<string, unknown>).demand === 'string'
  ) {
    return {
      stock: (raw as Record<string, unknown>).stock as string,
      demand: (raw as Record<string, unknown>).demand as string,
      steelSpecificWeight: sanitizeSteelSpecificWeight(
        (raw as Record<string, unknown>).steelSpecificWeight
      ),
    };
  }
  return buildOptimizationDataSnapshot(stockDetail, demandDetail, steelSpecificWeight);
}

function migrateV2State(d: Record<string, unknown>): AppState {
  const masterRows = (rows: unknown): MasterRow[] =>
    Array.isArray(rows) && rows.length
      ? rows.map(r => ({
          id: r.id || newId(),
          diameter: String(r.diameter ?? ''),
          qty: String(r.qty ?? ''),
          length: String(r.length ?? ''),
        }))
      : [blankMaster()];
  const dia = Number((d.result as Record<string, unknown>)?.diameter) || Number(d.diameter);
  const steelSpecificWeight = sanitizeSteelSpecificWeight(d.steelSpecificWeight);
  const stockDetail = masterRows(d.stockDetail);
  const demandDetail = masterRows(d.demandDetail);
  const result = normalizeResultRows(d.result as any, dia);
  return {
    schemaVersion: SCHEMA_VERSION,
    projectName:
      typeof d.projectName === 'string' ? d.projectName.slice(0, MAX_PROJECT_NAME_LENGTH) : '',
    steelSpecificWeight,
    stockDetail,
    demandDetail,
    result,
    completedOperationKeys: [],
    postOptimizationSnapshot: normalizeSnapshot(
      null,
      stockDetail,
      demandDetail,
      steelSpecificWeight,
      result !== null
    ),
  };
}

export function normalizeNewState(d: any): AppState {
  const rows = (value: unknown, fn: (r: any) => MasterRow): MasterRow[] =>
    Array.isArray(value) && value.length ? value.map(fn) : [fn({})];
  const master = (r: any): MasterRow => ({
    id: r.id || newId(),
    diameter: normalizeFieldValue(r.diameter),
    qty: normalizeFieldValue(r.qty),
    length: normalizeFieldValue(r.length),
  });

  const steelSpecificWeight = sanitizeSteelSpecificWeight(d.steelSpecificWeight);
  const stockDetail = rows(d.stockDetail, master);
  const demandDetail = rows(d.demandDetail, master);
  const result = normalizeResultRows(d.result as any, null);

  return {
    schemaVersion: SCHEMA_VERSION,
    projectName:
      typeof d.projectName === 'string' ? d.projectName.slice(0, MAX_PROJECT_NAME_LENGTH) : '',
    steelSpecificWeight,
    stockDetail,
    demandDetail,
    result,
    completedOperationKeys: Array.isArray(d.completedOperationKeys)
      ? d.completedOperationKeys.filter((x: unknown): x is string => typeof x === 'string')
      : [],
    postOptimizationSnapshot: normalizeSnapshot(
      d.postOptimizationSnapshot,
      stockDetail,
      demandDetail,
      steelSpecificWeight,
      result !== null
    ),
  };
}

export function defaults(): AppState {
  return {
    schemaVersion: SCHEMA_VERSION,
    projectName: '',
    steelSpecificWeight: DEFAULT_STEEL_SPECIFIC_WEIGHT,
    stockDetail: [blankMaster()],
    demandDetail: [blankMaster()],
    result: null,
    completedOperationKeys: [],
    postOptimizationSnapshot: null,
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaults();
    const d = JSON.parse(raw);
    if (!d || typeof d !== 'object') return defaults();
    if (d.schemaVersion === SCHEMA_VERSION || d.schemaVersion === 3) return normalizeNewState(d);
    if (d.schemaVersion === 2) return migrateV2State(d);
    return migrateOldState(d);
  } catch (e) {
    return defaults();
  }
}

export function saveState(state: AppState): boolean {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    return false;
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = res.indexOf(',');
      resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
    };
    reader.onerror = () => reject(reader.error || new Error('Errore lettura file'));
    reader.readAsDataURL(blob);
  });
}

function isMobileOrTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return coarse || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
}

export async function download(
  name: string,
  content: BlobPart,
  type = 'text/plain;charset=utf-8'
): Promise<'saved' | 'cancelled'> {
  const cleanMime = type.split(';')[0] || 'application/octet-stream';
  const blob = content instanceof Blob ? content : new Blob([content], { type });

  // 1) Bridge nativo Android APK (salva in Download tramite MediaStore)
  const nativeSaver = (window as any).AndroidFileSaver;
  if (nativeSaver && typeof nativeSaver.saveFile === 'function') {
    try {
      const b64 = await blobToBase64(blob);
      const ok = nativeSaver.saveFile(name, b64, cleanMime);
      if (ok) return 'saved';
    } catch {
      // Fallback alle strategie successive
    }
  }

  // 2) Smartphone PWA / Browser mobile: prova Web Share API con file reale
  if (
    isMobileOrTouchDevice() &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File === 'function'
  ) {
    try {
      const file = new File([blob], name, { type: cleanMime });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: name });
        return 'saved';
      }
    } catch (e: any) {
      if (e && e.name === 'AbortError') return 'cancelled';
      // Fallback al download classico tramite link
    }
  }

  // 3) Download browser standard tramite Object URL
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 4000);
  return 'saved';
}

export function appFileContent(state: AppState): string {
  const clean = normalizeNewState({ ...state, schemaVersion: SCHEMA_VERSION });
  return JSON.stringify(
    { ...clean, exportedAt: new Date().toISOString(), formatVersion: SCHEMA_VERSION },
    null,
    2
  );
}

let currentFileHandle: any = null;

function openHandleDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      resolve(null);
      return;
    }
    const req = indexedDB.open('barreCA-filehandles-v104', 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('handles')) {
        req.result.createObjectStore('handles');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function rememberFileHandle(handle: any) {
  currentFileHandle = handle;
  try {
    const db = await openHandleDb();
    if (!db) return;
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('handles', 'readwrite');
      tx.objectStore('handles').put(handle, 'currentAppFile');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (e) {}
}

export async function clearRememberedFileHandle() {
  currentFileHandle = null;
  try {
    const db = await openHandleDb();
    if (!db) return;
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('handles', 'readwrite');
      tx.objectStore('handles').delete('currentAppFile');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (e) {}
}

export async function getRememberedFileHandle(): Promise<any> {
  if (currentFileHandle) return currentFileHandle;
  try {
    const db = await openHandleDb();
    if (!db) return null;
    const h = await new Promise((resolve, reject) => {
      const tx = db.transaction('handles', 'readonly');
      const req = tx.objectStore('handles').get('currentAppFile');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    currentFileHandle = h;
    return h;
  } catch (e) {
    return null;
  }
}

export async function writeHandle(handle: any, content: BlobPart, type: string) {
  const writable = await handle.createWritable();
  await writable.write(new Blob([content], { type }));
  await writable.close();
}

let androidPickerCounter = 0;
const androidPickerCallbacks = new Map<
  string,
  (status: 'saved' | 'cancelled' | 'error') => void
>();

if (typeof window !== 'undefined') {
  (window as any).__onAndroidFilePickerResult = (callbackId: string, status: string) => {
    const cb = androidPickerCallbacks.get(callbackId);
    if (cb) {
      androidPickerCallbacks.delete(callbackId);
      cb(status === 'saved' ? 'saved' : status === 'cancelled' ? 'cancelled' : 'error');
    }
  };
}

export async function saveWithPicker({
  name,
  content,
  type,
  description,
  extension,
  startInDownloads = true,
}: {
  name: string;
  content: BlobPart;
  type: string;
  description: string;
  extension: string;
  startInDownloads?: boolean;
}): Promise<{ supported: boolean; cancelled?: boolean; handle?: any }> {
  const cleanMime = type.split(';')[0] || 'application/octet-stream';

  // 1) Bridge nativo Android APK: apre la finestra di sistema (SAF ACTION_CREATE_DOCUMENT)
  const nativeSaver = (window as any).AndroidFileSaver;
  if (nativeSaver && typeof nativeSaver.saveFileWithPicker === 'function') {
    try {
      const blob = content instanceof Blob ? content : new Blob([content], { type });
      const b64 = await blobToBase64(blob);
      const callbackId = `ap_${Date.now()}_${++androidPickerCounter}`;
      const status = await new Promise<'saved' | 'cancelled' | 'error'>(resolve => {
        androidPickerCallbacks.set(callbackId, resolve);
        try {
          const started = nativeSaver.saveFileWithPicker(name, b64, cleanMime, callbackId);
          if (!started) {
            androidPickerCallbacks.delete(callbackId);
            resolve('error');
          }
        } catch {
          androidPickerCallbacks.delete(callbackId);
          resolve('error');
        }
      });
      if (status === 'cancelled') return { supported: true, cancelled: true };
      if (status === 'saved') return { supported: true };
    } catch {
      // Fallback alle strategie successive
    }
  }

  // 2) File System Access API (Chrome / Edge desktop e browser compatibili)
  if (typeof (window as any).showSaveFilePicker !== 'function') {
    return { supported: false };
  }

  const picker = (window as any).showSaveFilePicker as (opts: any) => Promise<any>;
  const typeEntry = [
    {
      description,
      accept: { [cleanMime]: [extension] },
    },
  ];

  const attemptOptions: any[] = [
    {
      suggestedName: name,
      ...(startInDownloads ? { startIn: 'downloads' } : {}),
      types: typeEntry,
    },
    ...(startInDownloads ? [{ suggestedName: name, types: typeEntry }] : []),
    { suggestedName: name },
  ];

  for (const options of attemptOptions) {
    try {
      const handle = await picker(options);
      await writeHandle(handle, content, type);
      return { supported: true, handle };
    } catch (e: any) {
      if (e && e.name === 'AbortError') return { supported: true, cancelled: true };
      if (e && e.name === 'SecurityError') return { supported: false };
      // Se un'opzione (es. startIn) non è supportata, tenta la configurazione successiva
    }
  }

  return { supported: false };
}

export async function saveAsAppFile(state: AppState, onToast: (msg: string) => void) {
  const content = appFileContent(state);
  const fileName = buildExportFileName('taglio-barre-ca', 'json', state.projectName);
  try {
    const result = await saveWithPicker({
      name: fileName,
      content,
      type: 'application/json;charset=utf-8',
      description: 'Dati TAGLIO BARRE C.A.',
      extension: '.json',
    });
    if (result.cancelled) return;
    if (result.supported) {
      await rememberFileHandle(result.handle);
      onToast('File salvato');
      return;
    }
  } catch {
    // Fallback automatico al download diretto
  }
  const dlStatus = await download(fileName, content, 'application/json;charset=utf-8');
  if (dlStatus === 'saved') {
    onToast('File salvato');
  }
}

export async function saveCurrentFile(state: AppState, onToast: (msg: string) => void) {
  const content = appFileContent(state);
  const handle = await getRememberedFileHandle();
  if (handle && typeof handle.createWritable === 'function') {
    try {
      let permission = 'granted';
      if (typeof handle.queryPermission === 'function') {
        permission = await handle.queryPermission({ mode: 'readwrite' });
      }
      if (permission !== 'granted' && typeof handle.requestPermission === 'function') {
        permission = await handle.requestPermission({ mode: 'readwrite' });
      }
      if (permission === 'granted') {
        await writeHandle(handle, content, 'application/json;charset=utf-8');
        onToast('File salvato');
        return;
      }
    } catch (e) {}
  }
  await saveAsAppFile(state, onToast);
}
