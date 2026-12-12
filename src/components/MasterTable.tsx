import React, { useState, useRef, useEffect, useMemo } from 'react';
import { flushSync } from 'react-dom';
import { MasterRow } from '../types';
import {
  blankMaster,
  fmt,
  intFmt,
  inputNumber,
  unitWeight,
  validDiameter,
} from '../utils/math';
import { DiameterFilter } from './DiameterFilter';
import { ConfirmModal } from './ConfirmModal';
import {
  OfficeExcelImportIcon,
  OfficeExcelExportIcon,
  OfficeSortAZIcon,
  OfficeTrashIcon,
  OfficeAddCircleIcon,
  OfficeUndoIcon,
  OfficeStatusSuccessIcon,
  OfficeStatusWarningIcon,
  OfficeRulerIcon,
  OfficeWeightIcon,
} from './OfficeIcons';
import { InfoTooltip } from './InfoTooltip';
import { useSwipeRightDismiss } from './Toast';
import { animateScrollTop } from '../hooks/useKeyboardScroll';

interface MasterTableProps {
  kind: 'stockDetail' | 'demandDetail';
  title: string;
  subtitle: React.ReactNode;
  rows: MasterRow[];
  counterpartRows?: MasterRow[];
  onChangeRows: (rows: MasterRow[]) => void;
  onOpenSort: () => void;
  onImportXls: (file: File) => void;
  onExportXls: () => void;
  onToast: (msg: string) => void;
  selectedDiameters?: number[];
  onSelectDiameters?: (dias: number[]) => void;
}

interface DuplicateCandidate {
  sourceRowId: string;
  targetRowId: string;
  addQty: number;
}

interface DeletedBatchRecord {
  previousRows: MasterRow[];
  deletedCount: number;
  batchKey: string;
}

interface CoverageEntry {
  diameter: number;
  demandMeters: number;
  stockMeters: number;
  maxDemandLength: number;
  maxStockLength: number;
  status: 'ok' | 'low' | 'missing';
}

interface SwipeState {
  rowId: string;
  startX: number;
  startY: number;
  deltaX: number;
  isHorizontal: boolean;
}

const SWIPE_DELETE_THRESHOLD = 76;

export const MasterTable: React.FC<MasterTableProps> = ({
  kind,
  title,
  subtitle,
  rows,
  counterpartRows,
  onChangeRows,
  onOpenSort,
  onImportXls,
  onExportXls,
  onToast,
  selectedDiameters: propSelectedDiameters,
  onSelectDiameters: propOnSelectDiameters,
}) => {
  const [internalSelectedDiameters, setInternalSelectedDiameters] = useState<number[]>([]);
  const selectedDiameters =
    propSelectedDiameters !== undefined ? propSelectedDiameters : internalSelectedDiameters;
  const setSelectedDiameters = (dias: number[]) => {
    if (propOnSelectDiameters) {
      propOnSelectDiameters(dias);
    } else {
      setInternalSelectedDiameters(dias);
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const stickySectionHeadRef = useRef<HTMLDivElement>(null);
  const tableWrapRef = useRef<HTMLDivElement>(null);
  const bottomActionsRef = useRef<HTMLTableSectionElement>(null);
  const [stickyHeadHeight, setStickyHeadHeight] = useState<number>(56);

  const lastAddedRowIdRef = useRef<string | null>(null);
  const lastEnterTimestampRef = useRef<number>(0);
  const cellPreviousValuesRef = useRef<Record<string, string>>({});
  const skipDiaBlurCheckRef = useRef<string | null>(null);

  const [clearTableModalOpen, setClearTableModalOpen] = useState(false);
  const [deleteSelectedModalOpen, setDeleteSelectedModalOpen] = useState(false);
  const [duplicateCandidate, setDuplicateCandidate] = useState<DuplicateCandidate | null>(null);
  const [focusedDiaRowId, setFocusedDiaRowId] = useState<string | null>(null);

  // Modalità selezione multipla per eliminazione 1 / più / tutti i record
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(() => new Set());

  // Swipe verso destra per eliminazione rapida su smartphone (con sfondo rosso e cestino sotto)
  const swipeRef = useRef<SwipeState | null>(null);
  const [swipingRow, setSwipingRow] = useState<{
    rowId: string;
    offset: number;
    top: number;
    height: number;
  } | null>(null);

  const [deletedBatch, setDeletedBatch] = useState<DeletedBatchRecord | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  const handleDismissDeletedToast = () => {
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setDeletedBatch(null);
  };

  const undoSwipe = useSwipeRightDismiss(
    deletedBatch ? deletedBatch.batchKey : null,
    handleDismissDeletedToast
  );

  // Ripulisce eventuali ID selezionati non più presenti
  useEffect(() => {
    if (!isSelectionMode) return;
    const validIds = new Set(rows.map(r => r.id));
    setSelectedRowIds(prev => {
      let changed = false;
      const next = new Set<string>();
      prev.forEach(id => {
        if (validIds.has(id)) {
          next.add(id);
        } else {
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [rows, isSelectionMode]);

  useEffect(() => {
    setSelectedRowIds(new Set());
  }, [selectedDiameters]);

  // Misura dinamica dell'altezza del titolo sticky per agganciare perfettamente l'intestazione tabella
  useEffect(() => {
    const headEl = stickySectionHeadRef.current;
    if (!headEl) return;

    const updateHeight = () => {
      const h = Math.round(headEl.getBoundingClientRect().height);
      if (h > 0) setStickyHeadHeight(h);
    };

    updateHeight();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateHeight);
      observer.observe(headEl);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, []);

  /**
   * Mantiene la nuova riga e il pulsante "Aggiungi riga" visibili nell'area attiva
   * sopra la barra di navigazione flottante (senza costringere l'utente a scrollare a mano).
   */
  const ensureRowAndActionsVisible = (rowEl?: HTMLElement | null) => {
    const scrollEl = sectionRef.current?.closest('.app-scroll-area') as HTMLElement | null;
    if (!scrollEl) return;

    const anchorEl = bottomActionsRef.current || rowEl;
    if (!anchorEl) return;

    const scrollRect = scrollEl.getBoundingClientRect();
    const anchorRect = anchorEl.getBoundingClientRect();
    const bottomNav = document.querySelector<HTMLElement>('.floating-bottom-nav');
    const isBottomNavVisible =
      bottomNav !== null && window.getComputedStyle(bottomNav).display !== 'none';
    const bottomObstacle = isBottomNavVisible ? bottomNav.getBoundingClientRect().height + 26 : 24;
    const visibleBottom = scrollRect.bottom - bottomObstacle;

    if (anchorRect.bottom > visibleBottom) {
      const delta = anchorRect.bottom - visibleBottom + 10;
      animateScrollTop(scrollEl, scrollEl.scrollTop + delta, 280);
    } else if (rowEl) {
      const rowRect = rowEl.getBoundingClientRect();
      const visibleTop = scrollRect.top + stickyHeadHeight + 48;
      if (rowRect.top < visibleTop) {
        animateScrollTop(scrollEl, scrollEl.scrollTop + (rowRect.top - visibleTop), 260);
      }
    }
  };

  useEffect(() => {
    if (!lastAddedRowIdRef.current) return;
    const addedRowId = lastAddedRowIdRef.current;
    lastAddedRowIdRef.current = null;

    window.requestAnimationFrame(() => {
      const addedRowEl = document
        .querySelector<HTMLElement>(`[data-row-id="${addedRowId}"]`)
        ?.closest('tr');
      ensureRowAndActionsVisible(addedRowEl || null);
    });
  }, [rows]);

  const isFiltered = selectedDiameters.length > 0;
  const singleFilteredDiameter = selectedDiameters.length === 1 ? selectedDiameters[0] : null;
  const isDiaLocked = singleFilteredDiameter !== null;

  const effectiveRows = useMemo(() => {
    if (!isFiltered) return rows;
    const allowed = new Set(selectedDiameters);
    return rows.filter(r => {
      const d = inputNumber(r.diameter);
      return d !== null && allowed.has(d);
    });
  }, [rows, isFiltered, selectedDiameters]);

  const { statsMeters, statsWeight, statsPieces, validRowCount } = useMemo(() => {
    let meters = 0;
    let weight = 0;
    let pieces = 0;
    let validCount = 0;

    for (const r of effectiveRows) {
      const q = inputNumber(r.qty);
      const l = inputNumber(r.length);
      const d = inputNumber(r.diameter);
      if (validDiameter(d) && q && l && q > 0 && l > 0) {
        const m = (q * l) / 100;
        meters += m;
        pieces += q;
        weight += m * unitWeight(d!);
        validCount++;
      }
    }
    return {
      statsMeters: meters,
      statsWeight: weight,
      statsPieces: pieces,
      validRowCount: validCount,
    };
  }, [effectiveRows]);

  // Controllo live di copertura Giacenza -> Richiesta (solo nella scheda Richiesta)
  const stockCoverage = useMemo<CoverageEntry[]>(() => {
    if (kind !== 'demandDetail' || !counterpartRows) return [];

    const stockByDia = new Map<number, { meters: number; maxLen: number }>();
    for (const r of counterpartRows) {
      const d = inputNumber(r.diameter);
      const q = inputNumber(r.qty);
      const l = inputNumber(r.length);
      if (validDiameter(d) && q && l && q > 0 && l > 0) {
        const prev = stockByDia.get(d!) || { meters: 0, maxLen: 0 };
        prev.meters += (q * l) / 100;
        prev.maxLen = Math.max(prev.maxLen, l);
        stockByDia.set(d!, prev);
      }
    }

    const demandByDia = new Map<number, { meters: number; maxLen: number }>();
    for (const r of effectiveRows) {
      const d = inputNumber(r.diameter);
      const q = inputNumber(r.qty);
      const l = inputNumber(r.length);
      if (validDiameter(d) && q && l && q > 0 && l > 0) {
        const prev = demandByDia.get(d!) || { meters: 0, maxLen: 0 };
        prev.meters += (q * l) / 100;
        prev.maxLen = Math.max(prev.maxLen, l);
        demandByDia.set(d!, prev);
      }
    }

    const entries: CoverageEntry[] = [];
    for (const [diameter, dem] of Array.from(demandByDia.entries()).sort((a, b) => a[0] - b[0])) {
      const stk = stockByDia.get(diameter) || { meters: 0, maxLen: 0 };
      let status: 'ok' | 'low' | 'missing' = 'ok';
      if (stk.meters <= 0) {
        status = 'missing';
      } else if (stk.meters < dem.meters || stk.maxLen < dem.maxLen) {
        status = 'low';
      }
      entries.push({
        diameter,
        demandMeters: dem.meters,
        stockMeters: stk.meters,
        maxDemandLength: dem.maxLen,
        maxStockLength: stk.maxLen,
        status,
      });
    }
    return entries;
  }, [kind, counterpartRows, effectiveRows]);

  const checkDuplicates = (currentId: string, currentRows: MasterRow[]) => {
    const currentRow = currentRows.find(r => r.id === currentId);
    if (!currentRow) return;

    const curD = inputNumber(currentRow.diameter);
    const curL = inputNumber(currentRow.length);
    const curQ = inputNumber(currentRow.qty);

    if (!validDiameter(curD) || !curL || curL <= 0 || !curQ || curQ <= 0) {
      return;
    }

    const duplicateTarget = currentRows.find(
      r =>
        r.id !== currentId &&
        inputNumber(r.diameter) === curD &&
        inputNumber(r.length) === curL &&
        (inputNumber(r.qty) || 0) > 0
    );

    if (duplicateTarget) {
      setDuplicateCandidate({
        sourceRowId: currentId,
        targetRowId: duplicateTarget.id,
        addQty: curQ,
      });
    }
  };

  const handleCellChange = (id: string, field: 'diameter' | 'qty' | 'length', val: string) => {
    if (field === 'diameter') {
      if (isDiaLocked) return;
      const digitsOnly = val.replace(/\D/g, '').slice(0, 2);
      const updated = rows.map(r => (r.id === id ? { ...r, diameter: digitsOnly } : r));
      onChangeRows(updated);
      return;
    }
    const updated = rows.map(r => (r.id === id ? { ...r, [field]: val } : r));
    onChangeRows(updated);
  };

  const handleDiaFocus = (
    e: React.FocusEvent<HTMLInputElement>,
    id: string,
    currentVal: string
  ) => {
    if (isDiaLocked) return;
    document.body.classList.add('keyboard-input-open');
    cellPreviousValuesRef.current[`${id}_diameter`] = currentVal;
    setFocusedDiaRowId(id);
    const target = e.currentTarget;
    try {
      target.select();
    } catch {}
    window.requestAnimationFrame(() => {
      if (document.activeElement === target) {
        try {
          target.select();
        } catch {}
      }
    });
  };

  const commitDiameterValue = (
    id: string,
    rawVal: string,
    skipDuplicateCheck = false
  ): boolean => {
    const trimmed = rawVal.replace(/\D/g, '').trim();
    const prevVal = cellPreviousValuesRef.current[`${id}_diameter`] || '';

    if (trimmed === '') {
      cellPreviousValuesRef.current[`${id}_diameter`] = '';
      const current = rows.find(r => r.id === id);
      if (current && current.diameter !== '') {
        onChangeRows(rows.map(r => (r.id === id ? { ...r, diameter: '' } : r)));
      }
      return true;
    }

    const value = inputNumber(trimmed);
    if (!validDiameter(value)) {
      const updated = rows.map(r => (r.id === id ? { ...r, diameter: prevVal } : r));
      onChangeRows(updated);
      onToast('Diametro non valido (pari da 6 a 40 mm)');
      return false;
    }

    const normalized = String(value);
    cellPreviousValuesRef.current[`${id}_diameter`] = normalized;
    const updated = rows.map(r => (r.id === id ? { ...r, diameter: normalized } : r));
    onChangeRows(updated);
    if (!skipDuplicateCheck) {
      checkDuplicates(id, updated);
    }
    return true;
  };

  const handleDiaBlur = (id: string, rawVal: string) => {
    setFocusedDiaRowId(prev => (prev === id ? null : prev));
    setTimeout(() => {
      if (!document.activeElement || document.activeElement.tagName !== 'INPUT') {
        document.body.classList.remove('keyboard-input-open');
      }
    }, 150);

    if (skipDiaBlurCheckRef.current === id) {
      skipDiaBlurCheckRef.current = null;
      return;
    }

    commitDiameterValue(id, rawVal);
  };

  const handleCellFocus = (
    e: React.FocusEvent<HTMLInputElement>,
    id: string,
    field: 'qty' | 'length',
    currentVal: string
  ) => {
    document.body.classList.add('keyboard-input-open');
    cellPreviousValuesRef.current[`${id}_${field}`] = currentVal;
    try {
      e.target.select();
    } catch {}
  };

  const handleCellBlur = (id: string, field: 'qty' | 'length', rawVal: string) => {
    setTimeout(() => {
      if (!document.activeElement || document.activeElement.tagName !== 'INPUT') {
        document.body.classList.remove('keyboard-input-open');
      }
    }, 150);

    const trimmed = rawVal.trim();
    const prevVal = cellPreviousValuesRef.current[`${id}_${field}`] || '';

    if (trimmed === '') return;

    const value = inputNumber(trimmed);

    if (field === 'qty') {
      if (!Number.isInteger(value) || value! < 1 || value! > 10000) {
        const updated = rows.map(r => (r.id === id ? { ...r, qty: prevVal } : r));
        onChangeRows(updated);
        onToast('Quantità non valida (1 – 10.000)');
        return;
      }
    } else if (field === 'length') {
      if (!Number.isInteger(value) || value! < 1 || value! > 1200) {
        const updated = rows.map(r => (r.id === id ? { ...r, length: prevVal } : r));
        onChangeRows(updated);
        onToast('Lunghezza non valida (1 – 1.200 cm)');
        return;
      }
    }

    const normalized = String(value);
    const updated = rows.map(r => (r.id === id ? { ...r, [field]: normalized } : r));
    onChangeRows(updated);
    checkDuplicates(id, updated);
  };

  const handleConfirmMergeDuplicate = () => {
    if (!duplicateCandidate) return;
    const { sourceRowId, targetRowId, addQty } = duplicateCandidate;

    const updated = rows
      .map(r => {
        if (r.id === targetRowId) {
          const currentQty = inputNumber(r.qty) || 0;
          return { ...r, qty: String(currentQty + addQty) };
        }
        return r;
      })
      .filter(r => r.id !== sourceRowId);

    const finalRows = updated.length > 0 ? updated : [blankMaster()];
    onChangeRows(finalRows);
    setDuplicateCandidate(null);
    onToast('Quantità sommata');
  };

  const handleCancelMergeDuplicate = () => {
    if (!duplicateCandidate) return;
    const { sourceRowId } = duplicateCandidate;
    const updated = rows.map(r => (r.id === sourceRowId ? { ...r, qty: '', length: '' } : r));
    onChangeRows(updated);
    setDuplicateCandidate(null);
  };

  const getDefaultDiameterForNewRow = (preferredRow?: MasterRow): string => {
    if (singleFilteredDiameter !== null) return String(singleFilteredDiameter);
    if (preferredRow) {
      const prefD = inputNumber(preferredRow.diameter);
      if (validDiameter(prefD)) return String(prefD);
    }
    if (selectedDiameters.length > 0) {
      return String(selectedDiameters[0]);
    }
    for (let i = rows.length - 1; i >= 0; i--) {
      const d = inputNumber(rows[i].diameter);
      if (validDiameter(d)) return String(d);
    }
    return '';
  };

  const focusFieldSync = (
    targetRowId: string,
    targetField: 'diameter' | 'qty' | 'length',
    shouldEnsureVisible = false
  ) => {
    const nextEl = document.querySelector<HTMLElement>(
      `[data-row-id="${targetRowId}"][data-field="${targetField}"]`
    );
    if (!nextEl) return;

    try {
      nextEl.focus({ preventScroll: true });
    } catch {
      nextEl.focus();
    }
    if (nextEl instanceof HTMLInputElement) {
      try {
        nextEl.select();
      } catch {}
    }
    if (shouldEnsureVisible) {
      window.requestAnimationFrame(() => {
        ensureRowAndActionsVisible(nextEl.closest('tr'));
      });
    }
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLElement>,
    rowIndex: number,
    field: 'diameter' | 'qty' | 'length',
    rowId: string
  ) => {
    if (e.key !== 'Enter') return;

    e.preventDefault();
    e.stopPropagation();

    const now = Date.now();
    if (now - lastEnterTimestampRef.current < 160) return;
    lastEnterTimestampRef.current = now;

    if (field === 'diameter') {
      const currentRow = effectiveRows[rowIndex];
      const isValid = commitDiameterValue(rowId, currentRow?.diameter ?? '');
      if (!isValid) {
        focusFieldSync(rowId, 'diameter');
        return;
      }
      skipDiaBlurCheckRef.current = rowId;
      setFocusedDiaRowId(null);
      focusFieldSync(rowId, 'qty');
      return;
    }

    if (field === 'qty') {
      focusFieldSync(rowId, 'length');
      return;
    }

    // field === 'length': passa in modo sincrono alla riga successiva
    // mantenendo sempre aperta la tastiera numerica su smartphone.
    if (rowIndex < effectiveRows.length - 1) {
      const nextRow = effectiveRows[rowIndex + 1];
      const targetField: 'diameter' | 'qty' = isDiaLocked ? 'qty' : 'diameter';
      if (targetField === 'diameter') {
        flushSync(() => {
          setFocusedDiaRowId(nextRow.id);
        });
      }
      focusFieldSync(nextRow.id, targetField, true);
      return;
    }

    // Ultima riga: crea una nuova riga ereditando il diametro precedente
    // e lascia il focus su Diametro selezionato (pronto per conferma o modifica).
    const currentRow = effectiveRows[rowIndex];
    const inheritedDiameter = getDefaultDiameterForNewRow(currentRow);
    const newRow = blankMaster();
    if (inheritedDiameter) {
      newRow.diameter = inheritedDiameter;
    }

    const targetField: 'diameter' | 'qty' = isDiaLocked ? 'qty' : 'diameter';
    flushSync(() => {
      onChangeRows([...rows, newRow]);
      if (targetField === 'diameter') {
        setFocusedDiaRowId(newRow.id);
      }
    });

    focusFieldSync(newRow.id, targetField, true);
  };

  const handleAddRow = () => {
    const activeEl = document.activeElement;
    if (activeEl instanceof HTMLInputElement || activeEl instanceof HTMLTextAreaElement) {
      activeEl.blur();
    }
    const newRow = blankMaster();
    if (singleFilteredDiameter !== null) {
      newRow.diameter = String(singleFilteredDiameter);
    } else if (selectedDiameters.length > 0) {
      newRow.diameter = String(selectedDiameters[0]);
    }
    lastAddedRowIdRef.current = newRow.id;
    onChangeRows([...rows, newRow]);
  };

  const registerUndoBatch = (previousRows: MasterRow[], deletedCount: number) => {
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
    }
    setDeletedBatch({
      previousRows,
      deletedCount,
      batchKey: `${Date.now()}_${deletedCount}`,
    });
    undoTimerRef.current = window.setTimeout(() => {
      setDeletedBatch(null);
    }, 5500);
  };

  const handleDeleteRowIds = (idsToDelete: Set<string>) => {
    if (idsToDelete.size === 0) return;

    const targetRows = rows.filter(r => idsToDelete.has(r.id));
    if (targetRows.length === 0) return;

    const hasMeaningfulValues = targetRows.some(
      r => r.qty.trim() !== '' || r.length.trim() !== '' || r.diameter.trim() !== ''
    );
    const previousSnapshot = rows.map(r => ({ ...r }));
    const remaining = rows.filter(r => !idsToDelete.has(r.id));
    const finalRows = remaining.length > 0 ? remaining : [blankMaster()];

    onChangeRows(finalRows);

    if (hasMeaningfulValues) {
      registerUndoBatch(previousSnapshot, targetRows.length);
    }
  };

  const handleUndoDelete = () => {
    if (!deletedBatch) return;
    onChangeRows(deletedBatch.previousRows);
    const restoredCount = deletedBatch.deletedCount;
    setDeletedBatch(null);
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    onToast(restoredCount === 1 ? 'Riga ripristinata' : `${restoredCount} righe ripristinate`);
  };

  const handleToggleSelectionMode = () => {
    setIsSelectionMode(prev => {
      const next = !prev;
      if (!next) {
        setSelectedRowIds(new Set());
      }
      return next;
    });
  };

  const handleToggleRowSelection = (id: string) => {
    setSelectedRowIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const allVisibleSelected =
    effectiveRows.length > 0 && effectiveRows.every(r => selectedRowIds.has(r.id));

  const handleToggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedRowIds(new Set());
    } else {
      setSelectedRowIds(new Set(effectiveRows.map(r => r.id)));
    }
  };

  const handleRequestDeleteSelected = () => {
    if (selectedRowIds.size === 0) return;
    setDeleteSelectedModalOpen(true);
  };

  const handleConfirmDeleteSelected = () => {
    if (selectedRowIds.size === 0) {
      setDeleteSelectedModalOpen(false);
      return;
    }
    handleDeleteRowIds(new Set(selectedRowIds));
    setSelectedRowIds(new Set());
    setDeleteSelectedModalOpen(false);
    setIsSelectionMode(false);
  };

  const handleCancelSelectionMode = () => {
    setSelectedRowIds(new Set());
    setIsSelectionMode(false);
  };

  // Gestione swipe verso destra sulla riga per eliminazione rapida su smartphone
  const handleRowTouchStart = (e: React.TouchEvent<HTMLTableRowElement>, rowId: string) => {
    if (isSelectionMode || e.touches.length !== 1) return;
    const touch = e.touches[0];
    swipeRef.current = {
      rowId,
      startX: touch.clientX,
      startY: touch.clientY,
      deltaX: 0,
      isHorizontal: false,
    };
  };

  const handleRowTouchMove = (e: React.TouchEvent<HTMLTableRowElement>, rowId: string) => {
    const st = swipeRef.current;
    if (!st || st.rowId !== rowId || e.touches.length !== 1) return;

    const touch = e.touches[0];
    const dx = touch.clientX - st.startX;
    const dy = touch.clientY - st.startY;

    if (!st.isHorizontal) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
        swipeRef.current = null;
        setSwipingRow(null);
        return;
      }
      if (dx > 14 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        st.isHorizontal = true;
      }
    }

    if (st.isHorizontal) {
      const clamped = Math.max(0, Math.min(116, dx));
      st.deltaX = clamped;
      const trEl = e.currentTarget;
      const wrapEl = tableWrapRef.current;
      let top = trEl.offsetTop;
      let height = trEl.offsetHeight;
      if (wrapEl) {
        const wrapRect = wrapEl.getBoundingClientRect();
        const trRect = trEl.getBoundingClientRect();
        top = trRect.top - wrapRect.top;
        height = trRect.height;
      }
      setSwipingRow({ rowId, offset: clamped, top, height });
    }
  };

  const handleRowTouchEnd = (rowId: string) => {
    const st = swipeRef.current;
    swipeRef.current = null;
    if (!st || st.rowId !== rowId) {
      setSwipingRow(null);
      return;
    }

    if (st.isHorizontal && st.deltaX >= SWIPE_DELETE_THRESHOLD) {
      setSwipingRow(null);
      handleDeleteRowIds(new Set([rowId]));
    } else {
      setSwipingRow(null);
    }
  };

  const isTableEmpty =
    effectiveRows.length === 0 ||
    effectiveRows.every(r => !r.qty.trim() && !r.length.trim());

  const handleConfirmClearTable = () => {
    const previousSnapshot = rows.map(r => ({ ...r }));
    const prevCount = effectiveRows.filter(
      r => r.qty.trim() !== '' || r.length.trim() !== '' || r.diameter.trim() !== ''
    ).length;

    if (!isFiltered) {
      onChangeRows([blankMaster()]);
      setClearTableModalOpen(false);
      setIsSelectionMode(false);
      setSelectedRowIds(new Set());
      if (prevCount > 0) {
        registerUndoBatch(previousSnapshot, prevCount);
      } else {
        onToast('Tabella svuotata');
      }
    } else {
      const selectedSet = new Set(selectedDiameters);
      const remaining = rows.filter(r => {
        const d = inputNumber(r.diameter);
        return d === null || !selectedSet.has(d);
      });
      const updated = remaining.length > 0 ? remaining : [blankMaster()];
      onChangeRows(updated);
      setClearTableModalOpen(false);
      setIsSelectionMode(false);
      setSelectedRowIds(new Set());
      if (prevCount > 0) {
        registerUndoBatch(previousSnapshot, prevCount);
      } else {
        onToast(
          singleFilteredDiameter !== null
            ? `Eliminati Ø ${singleFilteredDiameter} mm`
            : 'Elementi filtrati eliminati'
        );
      }
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      onImportXls(file);
    }
    e.target.value = '';
  };

  const sortedFilterList = useMemo(
    () => [...selectedDiameters].sort((a, b) => a - b),
    [selectedDiameters]
  );

  const clearModalTitle = !isFiltered
    ? 'Svuota tabella'
    : singleFilteredDiameter !== null
    ? `Elimina elementi Ø ${singleFilteredDiameter} mm`
    : `Elimina elementi (${sortedFilterList.length} Ø)`;

  const clearModalMessage = !isFiltered
    ? 'Gli elementi della tabella stanno per essere eliminati definitivamente. Continuare?'
    : singleFilteredDiameter !== null
    ? `Gli elementi della tabella con diametro Ø ${singleFilteredDiameter} mm stanno per essere eliminati definitivamente. Continuare?`
    : `Gli elementi della tabella con i diametri selezionati (${sortedFilterList
        .map(d => `Ø ${d}`)
        .join(', ')} mm) stanno per essere eliminati definitivamente. Continuare?`;

  const deleteSelectedTitle =
    selectedRowIds.size === 1 ? 'Elimina elemento' : 'Elimina elementi';

  const deleteSelectedMessage =
    selectedRowIds.size === 1
      ? 'L’elemento selezionato sta per essere eliminato definitivamente. Continuare?'
      : `I ${selectedRowIds.size} elementi selezionati stanno per essere eliminati definitivamente. Continuare?`;

  const coverageIssues = stockCoverage.filter(c => c.status !== 'ok');
  const sectionKind = kind === 'stockDetail' ? 'stock' : 'demand';

  return (
    <section
      ref={sectionRef}
      className="page active master-page"
      id={`page-${kind}`}
      data-section={sectionKind}
      style={
        {
          '--master-sticky-top': `${Math.max(0, stickyHeadHeight - 1)}px`,
        } as React.CSSProperties
      }
    >
      {/* Testata sezione fissa allo scroll: Titolo + Info a sx, Azioni dati (Importa XLS, Esporta XLS) a dx */}
      <div ref={stickySectionHeadRef} className="section-head master-section-head">
        <div className="section-title-with-info">
          <h2>{title}</h2>
          <InfoTooltip content={subtitle} label={`Informazioni su ${title}`} />
        </div>

        <div className="section-toolbar">
          <button
            className="tool-btn"
            type="button"
            onClick={handleImportClick}
            title="Importa file Excel (.xlsx)"
            aria-label="Importa da Excel"
          >
            <OfficeExcelImportIcon size={28} />
            <span className="tool-btn-label">Importa</span>
          </button>
          <button
            className="tool-btn"
            type="button"
            onClick={onExportXls}
            title="Esporta dati tabella (.xlsx, .json, .csv)"
            aria-label="Esporta dati tabella"
          >
            <OfficeExcelExportIcon size={28} />
            <span className="tool-btn-label">Esporta</span>
          </button>
          <input
            ref={fileInputRef}
            className="file-input"
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={handleFileInputChange}
          />
        </div>
      </div>

      {/* KPI essenziali: Sviluppo e Peso con sfondo sfumato ed elementi grafici sobri */}
      <div className="kpi-grid kpi-grid-2">
        <div className="kpi-card kpi-card--meters">
          <svg
            className="kpi-bg-graphic"
            viewBox="0 0 96 64"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M8 52H88M16 52V38M28 52V44M40 52V34M52 52V44M64 52V38M76 52V44M88 52V32"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M16 24H82M16 24L22 19M16 24L22 29M82 24L76 19M82 24L76 29"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.65"
            />
          </svg>
          <div className="kpi-card-head">
            <span className="kpi-label">
              {singleFilteredDiameter !== null
                ? `Sviluppo Ø ${singleFilteredDiameter} mm`
                : isFiltered
                ? `Sviluppo (${sortedFilterList.length} Ø)`
                : 'Sviluppo complessivo'}
            </span>
            <span className="kpi-icon-wrap" aria-hidden="true">
              <OfficeRulerIcon size={20} />
            </span>
          </div>
          <div className="kpi-value">
            {fmt(statsMeters)} <span className="kpi-unit">m</span>
          </div>
          <div className="kpi-meta">
            {intFmt(statsPieces)} {statsPieces === 1 ? 'pezzo' : 'pezzi'} · {validRowCount}{' '}
            {validRowCount === 1 ? 'voce' : 'voci'}
          </div>
        </div>

        <div className="kpi-card kpi-card--weight">
          <svg
            className="kpi-bg-graphic"
            viewBox="0 0 96 64"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="64" cy="36" r="22" stroke="currentColor" strokeWidth="2.4" />
            <circle cx="64" cy="36" r="14" stroke="currentColor" strokeWidth="1.8" strokeDasharray="4 4" />
            <circle cx="64" cy="36" r="5" fill="currentColor" opacity="0.55" />
            <path
              d="M34 52L46 40M42 18L86 18"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.55"
            />
          </svg>
          <div className="kpi-card-head">
            <span className="kpi-label">
              {singleFilteredDiameter !== null
                ? `Peso Ø ${singleFilteredDiameter} mm`
                : isFiltered
                ? `Peso (${sortedFilterList.length} Ø)`
                : 'Peso totale acciaio'}
            </span>
            <span className="kpi-icon-wrap" aria-hidden="true">
              <OfficeWeightIcon size={20} />
            </span>
          </div>
          <div className="kpi-value">
            {fmt(statsWeight)} <span className="kpi-unit">kg</span>
          </div>
          <div className="kpi-meta">Acciaio B450C</div>
        </div>
      </div>

      {/* Barra controllo copertura scorte (visibile in Richiesta quando ci sono record validi) */}
      {kind === 'demandDetail' && stockCoverage.length > 0 && (
        <div
          className={`coverage-strip ${coverageIssues.length > 0 ? 'has-warning' : 'is-ok'}`}
          role="status"
        >
          <span className="coverage-icon" aria-hidden="true">
            {coverageIssues.length > 0 ? (
              <OfficeStatusWarningIcon size={19} />
            ) : (
              <OfficeStatusSuccessIcon size={19} />
            )}
          </span>
          <div className="coverage-body">
            {coverageIssues.length === 0 ? (
              <span>
                <strong>Copertura Giacenza ok</strong> —{' '}
                {stockCoverage.length === 1
                  ? 'scorte sufficienti per il diametro richiesto.'
                  : 'scorte sufficienti per i diametri richiesti.'}
              </span>
            ) : (
              <span>
                <strong>Verifica Giacenza:</strong>{' '}
                {coverageIssues
                  .map(c =>
                    c.status === 'missing'
                      ? `Ø ${c.diameter} assente in giacenza`
                      : c.maxStockLength < c.maxDemandLength
                      ? `Ø ${c.diameter} barre max ${fmt(c.maxStockLength / 100)} m < taglio ${fmt(c.maxDemandLength / 100)} m`
                      : `Ø ${c.diameter} scorta ridotta (${fmt(c.stockMeters)} m su ${fmt(c.demandMeters)} m)`
                  )
                  .join(' · ')}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Pannello Tabella Dati */}
      <div className="panel master-panel">
        {/* Fascia 1: Titolo Elenco + Azioni Ordina e Cestino */}
        <div className="panel-head master-panel-head">
          <div className="panel-head-top-row">
            <h3>{kind === 'stockDetail' ? 'Elenco Giacenza' : 'Elenco Richiesta'}</h3>

            <div className="panel-head-actions">
              <button
                className="panel-action-btn sort-action-btn"
                type="button"
                onClick={onOpenSort}
                title={`Ordina ${kind === 'stockDetail' ? 'Giacenza' : 'Richiesta'}`}
                aria-label="Ordina tabella"
              >
                <OfficeSortAZIcon size={17} />
                <span>Ordina</span>
              </button>

              <button
                className={`panel-action-btn delete-mode-btn delete-mode-icon-only ${
                  isSelectionMode ? 'is-active' : ''
                }`.trim()}
                type="button"
                onClick={handleToggleSelectionMode}
                title={
                  isSelectionMode
                    ? 'Chiudi modalità eliminazione'
                    : 'Seleziona uno, più o tutti i record da eliminare'
                }
                aria-label={isSelectionMode ? 'Esci da elimina righe' : 'Elimina righe'}
                aria-pressed={isSelectionMode}
              >
                {isSelectionMode ? (
                  <span className="delete-mode-close-x" aria-hidden="true">
                    ×
                  </span>
                ) : (
                  <OfficeTrashIcon size={25} />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Fascia 2 dedicata: Casella filtro diametri + Etichette opzioni selezionate */}
        <div className="diameter-filter-bar" role="region" aria-label="Filtro diametri">
          <DiameterFilter
            rows={rows}
            selectedDiameters={selectedDiameters}
            onSelectDiameters={setSelectedDiameters}
            id={`diameter-filter-${kind}`}
          />
        </div>

        {/* Barra contestuale di eliminazione su una sola riga (3 pulsanti) */}
        {isSelectionMode && (
          <div className="selection-action-bar" role="region" aria-label="Azioni eliminazione righe">
            <div className="selection-bar-actions">
              <button
                type="button"
                className="btn xs btn-danger-bg selection-action-btn"
                onClick={handleRequestDeleteSelected}
                disabled={selectedRowIds.size === 0}
              >
                Elimina ({selectedRowIds.size})
              </button>
              <button
                type="button"
                className="btn xs ghost selection-clear-all-btn selection-action-btn"
                onClick={() => setClearTableModalOpen(true)}
                disabled={isTableEmpty}
              >
                Svuota tutto
              </button>
              <button
                type="button"
                className="btn xs neutral selection-cancel-btn selection-action-btn"
                onClick={handleCancelSelectionMode}
              >
                Annulla
              </button>
            </div>
          </div>
        )}

        <div className="panel-body">
          <div className="table-wrap master-table-wrap" ref={tableWrapRef}>
            {swipingRow && swipingRow.offset > 2 && (
              <div
                className={`row-swipe-underlay ${
                  swipingRow.offset >= SWIPE_DELETE_THRESHOLD ? 'is-armed' : ''
                }`.trim()}
                style={{ top: `${swipingRow.top}px`, height: `${swipingRow.height}px` }}
                aria-hidden="true"
              >
                <span className="row-swipe-underlay-icon">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
                    <path
                      d="M9 3.5h6M4.5 6.5h15M6.5 6.5l1 12.5a1.8 1.8 0 0 0 1.8 1.6h5.4a1.8 1.8 0 0 0 1.8-1.6l1-12.5M10 10.5v6M14 10.5v6"
                      stroke="#FFFFFF"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </div>
            )}

            <table
              className={`data-table master-table ${isSelectionMode ? 'is-selecting' : ''}`.trim()}
            >
              <colgroup>
                {isSelectionMode && <col className="select-col" />}
                <col className="dia" />
                <col className="qty" />
                <col className="length" />
                <col className="weight" />
              </colgroup>
              <thead>
                <tr>
                  {isSelectionMode && (
                    <th className="select-th" aria-label="Selezione riga">
                      <input
                        type="checkbox"
                        className="table-checkbox"
                        checked={allVisibleSelected}
                        onChange={handleToggleSelectAllVisible}
                        aria-label="Seleziona tutte le righe"
                      />
                    </th>
                  )}
                  <th>
                    <span className="th-line1">Ø</span>
                    <span className="th-line2">mm</span>
                  </th>
                  <th>
                    <span className="th-line1">Numero</span>
                    <span className="th-line2">nr</span>
                  </th>
                  <th>
                    <span className="th-line1">Lunghezza</span>
                    <span className="th-line2">cm</span>
                  </th>
                  <th>
                    <span className="th-line1">Peso</span>
                    <span className="th-line2">kg</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {effectiveRows.map((r, i) => {
                  const q = inputNumber(r.qty);
                  const l = inputNumber(r.length);
                  const d = inputNumber(r.diameter);
                  const rowWeight =
                    Number.isInteger(q) &&
                    q! > 0 &&
                    q! <= 10000 &&
                    Number.isInteger(l) &&
                    l! > 0 &&
                    l! <= 1200 &&
                    validDiameter(d)
                      ? ((q! * l!) / 100) * unitWeight(d!)
                      : 0;

                  const isRowSelected = isSelectionMode && selectedRowIds.has(r.id);
                  const isSwiping = swipingRow?.rowId === r.id;
                  const swipeOffset = isSwiping ? swipingRow.offset : 0;
                  const isSwipeReady = swipeOffset >= SWIPE_DELETE_THRESHOLD;
                  const isDiaFocused = focusedDiaRowId === r.id;
                  const diaDisplayValue = isDiaFocused
                    ? r.diameter
                    : r.diameter
                    ? `Ø ${r.diameter}`
                    : '';

                  return (
                    <tr
                      key={r.id}
                      className={`${isRowSelected ? 'row-selected' : ''} ${
                        isSwiping ? 'row-swiping-delete' : ''
                      } ${isSwipeReady ? 'row-swipe-armed' : ''}`.trim()}
                      style={
                        isSwiping
                          ? { transform: `translateX(${swipeOffset}px)` }
                          : undefined
                      }
                      onTouchStart={e => handleRowTouchStart(e, r.id)}
                      onTouchMove={e => handleRowTouchMove(e, r.id)}
                      onTouchEnd={() => handleRowTouchEnd(r.id)}
                      onTouchCancel={() => {
                        swipeRef.current = null;
                        setSwipingRow(null);
                      }}
                    >
                      {isSelectionMode && (
                        <td
                          className="select-cell"
                          onClick={() => handleToggleRowSelection(r.id)}
                        >
                          <input
                            type="checkbox"
                            className="table-checkbox"
                            checked={isRowSelected}
                            onChange={() => handleToggleRowSelection(r.id)}
                            onClick={e => e.stopPropagation()}
                            aria-label={`Seleziona riga ${i + 1}`}
                          />
                        </td>
                      )}
                      <td>
                        <input
                          className={`cell-input cell-dia-input ${
                            isDiaLocked ? 'cell-input-readonly' : ''
                          }`.trim()}
                          type="text"
                          inputMode="numeric"
                          enterKeyHint="next"
                          data-row-id={r.id}
                          data-field="diameter"
                          aria-label={`Diametro riga ${i + 1}`}
                          value={diaDisplayValue}
                          placeholder="Ø"
                          readOnly={isDiaLocked}
                          tabIndex={isDiaLocked ? -1 : 0}
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          title={
                            isDiaLocked
                              ? `Diametro bloccato sul filtro Ø ${singleFilteredDiameter} mm`
                              : 'Inserisci diametro pari (6–40 mm)'
                          }
                          onFocus={e => handleDiaFocus(e, r.id, r.diameter)}
                          onChange={e => handleCellChange(r.id, 'diameter', e.target.value)}
                          onBlur={e => handleDiaBlur(r.id, e.target.value)}
                          onKeyDown={e => handleKeyDown(e, i, 'diameter', r.id)}
                        />
                      </td>
                      <td>
                        <input
                          className="cell-input"
                          type="number"
                          min="1"
                          max="10000"
                          step="1"
                          inputMode="numeric"
                          enterKeyHint="next"
                          data-row-id={r.id}
                          data-field="qty"
                          aria-label={`Numero riga ${i + 1}`}
                          value={r.qty}
                          placeholder="Nr."
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          onFocus={e => handleCellFocus(e, r.id, 'qty', e.target.value)}
                          onChange={e => handleCellChange(r.id, 'qty', e.target.value)}
                          onBlur={e => handleCellBlur(r.id, 'qty', e.target.value)}
                          onKeyDown={e => handleKeyDown(e, i, 'qty', r.id)}
                        />
                      </td>
                      <td>
                        <input
                          className="cell-input"
                          type="number"
                          min="1"
                          max="1200"
                          step="1"
                          inputMode="numeric"
                          enterKeyHint="next"
                          data-row-id={r.id}
                          data-field="length"
                          aria-label={`Lunghezza in centimetri riga ${i + 1}`}
                          value={r.length}
                          placeholder="cm"
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          onFocus={e => handleCellFocus(e, r.id, 'length', e.target.value)}
                          onChange={e => handleCellChange(r.id, 'length', e.target.value)}
                          onBlur={e => handleCellBlur(r.id, 'length', e.target.value)}
                          onKeyDown={e => handleKeyDown(e, i, 'length', r.id)}
                        />
                      </td>
                      <td className="weight-cell">
                        <span>{rowWeight > 0 ? fmt(rowWeight) : '—'}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot ref={bottomActionsRef}>
                <tr className="add-row-footer-row">
                  <td colSpan={isSelectionMode ? 5 : 4}>
                    <button
                      type="button"
                      className="add-row-footer-btn"
                      onClick={handleAddRow}
                      aria-label="Aggiungi nuova riga"
                    >
                      <OfficeAddCircleIcon size={18} />
                      <span>Aggiungi nuova riga</span>
                    </button>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="table-keyboard-bottom-spacer" aria-hidden="true" />
        </div>
      </div>

      {/* Toast Undo eliminazione riga/righe scorribile verso destra */}
      {deletedBatch && (
        <div
          className={`undo-toast ${undoSwipe.isDragging ? 'is-swiping' : ''}`.trim()}
          role="alert"
          style={undoSwipe.style}
          {...undoSwipe.handlers}
        >
          <span>
            {deletedBatch.deletedCount === 1
              ? 'Riga eliminata'
              : `${deletedBatch.deletedCount} righe eliminate`}
          </span>
          <button
            type="button"
            className="undo-toast-btn"
            onClick={handleUndoDelete}
            title="Annulla eliminazione"
          >
            <OfficeUndoIcon size={16} />
            <span>Annulla</span>
          </button>
        </div>
      )}

      {/* Modale Conferma Eliminazione Singola / Multipla */}
      <ConfirmModal
        isOpen={deleteSelectedModalOpen}
        title={deleteSelectedTitle}
        message={deleteSelectedMessage}
        confirmText="Elimina"
        cancelText="Annulla"
        confirmStyle="danger"
        headerTone="blue"
        showCloseButton={false}
        closeOnBackdrop={false}
        onConfirm={handleConfirmDeleteSelected}
        onCancel={() => setDeleteSelectedModalOpen(false)}
      />

      {/* Modale Svuota Tabella */}
      <ConfirmModal
        isOpen={clearTableModalOpen}
        title={clearModalTitle}
        message={clearModalMessage}
        confirmText="Elimina tutti"
        cancelText="Annulla"
        confirmStyle="danger"
        headerTone="blue"
        showCloseButton={false}
        closeOnBackdrop={false}
        onConfirm={handleConfirmClearTable}
        onCancel={() => setClearTableModalOpen(false)}
      />

      {/* Modale Duplicato */}
      <ConfirmModal
        isOpen={duplicateCandidate !== null}
        title="Elemento già presente"
        message="La stessa lunghezza è già presente in tabella: la quantità verrà sommata alla riga esistente."
        confirmText="Somma"
        cancelText="Annulla"
        showCancel={true}
        showCloseButton={false}
        closeOnBackdrop={false}
        onConfirm={handleConfirmMergeDuplicate}
        onCancel={handleCancelMergeDuplicate}
      />
    </section>
  );
};
