import React, { useState, useRef, useEffect, useMemo } from 'react';
import { MasterRow } from '../types';
import {
  blankMaster,
  fmt,
  intFmt,
  inputNumber,
  isBlankMaster,
  newId,
  unitWeight,
  validDiameter,
} from '../utils/math';
import { STANDARD_BAR_LENGTHS, VALID_DIAMETERS } from '../utils/constants';
import { DiameterFilter } from './DiameterFilter';
import { ConfirmModal } from './ConfirmModal';
import { PasteModal } from './PasteModal';
import {
  OfficeExcelImportIcon,
  OfficeExcelExportIcon,
  OfficeSortAZIcon,
  OfficeTrashIcon,
  OfficeAddCircleIcon,
  OfficeUndoIcon,
  ClipboardPasteIcon,
  OfficeStatusSuccessIcon,
  OfficeStatusWarningIcon,
} from './OfficeIcons';
import { InfoTooltip } from './InfoTooltip';
import { useSwipeRightDismiss } from './Toast';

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
  selectedDiameter?: number | 'all';
  onSelectDiameter?: (dia: number | 'all') => void;
}

interface DuplicateCandidate {
  sourceRowId: string;
  targetRowId: string;
  addQty: number;
}

interface DeletedRowRecord {
  row: MasterRow;
  index: number;
}

interface CoverageEntry {
  diameter: number;
  demandMeters: number;
  stockMeters: number;
  maxDemandLength: number;
  maxStockLength: number;
  status: 'ok' | 'low' | 'missing';
}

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
  selectedDiameter: propSelectedDiameter,
  onSelectDiameter: propOnSelectDiameter,
}) => {
  const [internalSelectedDiameter, setInternalSelectedDiameter] = useState<number | 'all'>('all');
  const selectedDiameter = propSelectedDiameter !== undefined ? propSelectedDiameter : internalSelectedDiameter;
  const setSelectedDiameter = (dia: number | 'all') => {
    if (propOnSelectDiameter) {
      propOnSelectDiameter(dia);
    } else {
      setInternalSelectedDiameter(dia);
    }
  };
  const fileInputRef = useRef<HTMLInputElement>(null);

  const nextFocusTargetRef = useRef<{ rowId: string; field: 'diameter' | 'qty' } | null>(null);
  const lastAddedRowIdRef = useRef<string | null>(null);
  const lastEnterTimestampRef = useRef<number>(0);
  const cellPreviousValuesRef = useRef<Record<string, string>>({});

  const [clearTableModalOpen, setClearTableModalOpen] = useState(false);
  const [duplicateCandidate, setDuplicateCandidate] = useState<DuplicateCandidate | null>(null);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [pasteInitialText, setPasteInitialText] = useState('');

  const [deletedRecord, setDeletedRecord] = useState<DeletedRowRecord | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  const handleDismissDeletedToast = () => {
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setDeletedRecord(null);
  };

  const undoSwipe = useSwipeRightDismiss(
    deletedRecord ? `${deletedRecord.row.id}_${deletedRecord.index}` : null,
    handleDismissDeletedToast
  );

  const scrollElementIntoWorkArea = (el: HTMLElement) => {
    if (!el) return;
    const isCoarsePointer =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
    if (isCoarsePointer || window.innerWidth < 768) {
      return;
    }

    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const topSafe = 68;
    const bottomSafe = vh * 0.25;

    if (rect.top >= topSafe && rect.bottom <= vh - bottomSafe) {
      return;
    }

    el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  };

  useEffect(() => {
    if (nextFocusTargetRef.current) {
      const { rowId, field } = nextFocusTargetRef.current;
      const targetEl = document.querySelector<HTMLElement>(
        `[data-row-id="${rowId}"][data-field="${field}"]`
      );
      if (targetEl) {
        try {
          targetEl.focus({ preventScroll: true });
        } catch {
          targetEl.focus();
        }
        if (targetEl instanceof HTMLInputElement) {
          try {
            targetEl.select();
          } catch {}
        }
        setTimeout(() => scrollElementIntoWorkArea(targetEl), 30);
      }
      nextFocusTargetRef.current = null;
    } else if (lastAddedRowIdRef.current) {
      const addedRowId = lastAddedRowIdRef.current;
      const addedRowEl = document
        .querySelector<HTMLElement>(`[data-row-id="${addedRowId}"]`)
        ?.closest('tr');
      if (addedRowEl) {
        addedRowEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      }
      lastAddedRowIdRef.current = null;
    }
  }, [rows]);

  const isFiltered = selectedDiameter !== 'all';

  const effectiveRows = useMemo(
    () =>
      rows.filter(r => {
        if (!isFiltered) return true;
        return inputNumber(r.diameter) === selectedDiameter;
      }),
    [rows, isFiltered, selectedDiameter]
  );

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
    return { statsMeters: meters, statsWeight: weight, statsPieces: pieces, validRowCount: validCount };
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
    if (field === 'diameter' && isFiltered) return;
    const updated = rows.map(r => (r.id === id ? { ...r, [field]: val } : r));
    onChangeRows(updated);
    if (field === 'diameter' && val !== '') {
      checkDuplicates(id, updated);
    }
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

  // Incolla multi-riga direttamente da Excel/Fogli se l'utente fa Ctrl+V in una cella
  const handleCellPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData?.getData('text/plain') || '';
    if (text.includes('\t') || text.includes('\n')) {
      e.preventDefault();
      setPasteInitialText(text);
      setPasteModalOpen(true);
    }
  };

  const handleImportPastedRows = (pastedRows: MasterRow[], mode: 'append' | 'replace') => {
    if (mode === 'replace') {
      onChangeRows(pastedRows);
      onToast(`${pastedRows.length} righe importate`);
      return;
    }

    // Accoda sommando eventuali duplicati (stesso diametro + stessa lunghezza)
    const nonBlankExisting = rows.filter(r => !isBlankMaster(r)).map(r => ({ ...r }));
    for (const incoming of pastedRows) {
      const existing = nonBlankExisting.find(
        r =>
          inputNumber(r.diameter) === inputNumber(incoming.diameter) &&
          inputNumber(r.length) === inputNumber(incoming.length) &&
          (inputNumber(r.qty) || 0) > 0
      );
      if (existing) {
        const nextQty = (inputNumber(existing.qty) || 0) + (inputNumber(incoming.qty) || 0);
        existing.qty = String(Math.min(10000, nextQty));
      } else {
        nonBlankExisting.push({ ...incoming, id: newId() });
      }
    }

    onChangeRows(nonBlankExisting.length > 0 ? nonBlankExisting : [blankMaster()]);
    onToast(`${pastedRows.length} righe accodate`);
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

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLElement>,
    rowIndex: number,
    field: 'diameter' | 'qty' | 'length',
    rowId: string
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();

      const now = Date.now();
      if (now - lastEnterTimestampRef.current < 200) return;
      lastEnterTimestampRef.current = now;

      const focusField = (targetRowId: string, targetField: 'diameter' | 'qty' | 'length', shouldScroll = false) => {
        const nextEl = document.querySelector<HTMLElement>(
          `[data-row-id="${targetRowId}"][data-field="${targetField}"]`
        );
        if (nextEl) {
          setTimeout(() => {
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
            if (shouldScroll) scrollElementIntoWorkArea(nextEl);
          }, 30);
        }
      };

      if (field === 'diameter') {
        focusField(rowId, 'qty');
      } else if (field === 'qty') {
        focusField(rowId, 'length');
      } else if (field === 'length') {
        if (rowIndex < effectiveRows.length - 1) {
          const nextRow = effectiveRows[rowIndex + 1];
          focusField(nextRow.id, isFiltered ? 'qty' : 'diameter', true);
        } else {
          const newRow = blankMaster();
          if (isFiltered) {
            newRow.diameter = String(selectedDiameter);
          }
          nextFocusTargetRef.current = {
            rowId: newRow.id,
            field: isFiltered ? 'qty' : 'diameter',
          };
          onChangeRows([...rows, newRow]);
        }
      }
    }
  };

  const getDefaultDiameterForNewRow = (): string => {
    if (isFiltered) return String(selectedDiameter);
    for (let i = rows.length - 1; i >= 0; i--) {
      const d = inputNumber(rows[i].diameter);
      if (validDiameter(d)) return String(d);
    }
    return '';
  };

  const handleAddRow = (presetLengthCm?: number) => {
    const activeEl = document.activeElement;
    if (activeEl instanceof HTMLInputElement || activeEl instanceof HTMLTextAreaElement) {
      activeEl.blur();
    }
    const newRow = blankMaster();
    if (isFiltered) {
      newRow.diameter = String(selectedDiameter);
    } else if (presetLengthCm) {
      newRow.diameter = getDefaultDiameterForNewRow();
    }
    if (presetLengthCm) {
      newRow.length = String(presetLengthCm);
    }
    nextFocusTargetRef.current = null;
    lastAddedRowIdRef.current = newRow.id;
    onChangeRows([...rows, newRow]);
  };

  const handleDeleteRow = (id: string, index: number) => {
    const targetRow = rows.find(r => r.id === id);
    if (!targetRow) return;

    const hasMeaningfulValues = targetRow.qty.trim() !== '' || targetRow.length.trim() !== '';
    const updated = rows.filter(r => r.id !== id);
    const finalRows = updated.length > 0 ? updated : [blankMaster()];
    onChangeRows(finalRows);

    if (hasMeaningfulValues) {
      if (undoTimerRef.current) {
        window.clearTimeout(undoTimerRef.current);
      }
      setDeletedRecord({ row: targetRow, index });
      undoTimerRef.current = window.setTimeout(() => {
        setDeletedRecord(null);
      }, 5000);
    }
  };

  const handleUndoDelete = () => {
    if (!deletedRecord) return;
    const restored = [...rows];
    restored.splice(deletedRecord.index, 0, deletedRecord.row);
    onChangeRows(restored);
    setDeletedRecord(null);
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
    }
    onToast('Riga ripristinata');
  };

  const isTableEmpty =
    effectiveRows.length === 0 ||
    effectiveRows.every(r => !r.qty.trim() && !r.length.trim());

  const handleConfirmClearTable = () => {
    if (selectedDiameter === 'all') {
      onChangeRows([blankMaster()]);
      setClearTableModalOpen(false);
      onToast('Tabella svuotata');
    } else {
      const remaining = rows.filter(r => inputNumber(r.diameter) !== selectedDiameter);
      const updated = remaining.length > 0 ? remaining : [blankMaster()];
      onChangeRows(updated);
      setClearTableModalOpen(false);
      onToast(`Eliminati Ø ${selectedDiameter} mm`);
    }
  };

  const handleHeaderClearClick = () => {
    if (isTableEmpty) return;
    setClearTableModalOpen(true);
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

  const clearModalTitle =
    selectedDiameter === 'all'
      ? 'Svuota tabella'
      : `Elimina elementi Ø ${selectedDiameter} mm`;

  const clearModalMessage =
    selectedDiameter === 'all'
      ? 'Gli elementi della tabella stanno per essere eliminati definitivamente. Continuare?'
      : `Gli elementi della tabella con diametro Ø ${selectedDiameter} mm stanno per essere eliminati definitivamente. Continuare?`;

  const coverageIssues = stockCoverage.filter(c => c.status !== 'ok');

  return (
    <section className="page active" id={`page-${kind}`}>
      {/* Testata sezione: Titolo + Info a sx, Azioni dati (Incolla, Importa XLS, Esporta XLS) a dx */}
      <div className="section-head">
        <div className="section-title-with-info">
          <h2>{title}</h2>
          <InfoTooltip content={subtitle} label={`Informazioni su ${title}`} />
        </div>

        <div className="section-toolbar">
          <button
            className="tool-btn"
            type="button"
            onClick={() => {
              setPasteInitialText('');
              setPasteModalOpen(true);
            }}
            title="Incolla righe da Excel o Appunti"
            aria-label="Incolla da Excel"
          >
            <ClipboardPasteIcon size={17} />
            <span className="tool-btn-label">Incolla</span>
          </button>
          <button
            className="tool-btn"
            type="button"
            onClick={handleImportClick}
            title="Importa file Excel (.xlsx)"
            aria-label="Importa da Excel"
          >
            <OfficeExcelImportIcon size={17} />
            <span className="tool-btn-label">Importa</span>
          </button>
          <button
            className="tool-btn"
            type="button"
            onClick={onExportXls}
            title="Esporta file Excel (.xlsx)"
            aria-label="Esporta in Excel"
          >
            <OfficeExcelExportIcon size={17} />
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

      {/* KPI essenziali: Sviluppo e Peso (single elevation, no cards-in-cards) */}
      <div className="kpi-grid kpi-grid-2">
        <div className="kpi-card">
          <div className="kpi-label">
            {isFiltered ? `Sviluppo Ø ${selectedDiameter} mm` : 'Sviluppo complessivo'}
          </div>
          <div className="kpi-value">
            {fmt(statsMeters)} <span className="kpi-unit">m</span>
          </div>
          <div className="kpi-meta">
            {intFmt(statsPieces)} {statsPieces === 1 ? 'pezzo' : 'pezzi'} · {validRowCount}{' '}
            {validRowCount === 1 ? 'voce' : 'voci'}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            {isFiltered ? `Peso Ø ${selectedDiameter} mm` : 'Peso totale acciaio'}
          </div>
          <div className="kpi-value">
            {fmt(statsWeight)} <span className="kpi-unit">kg</span>
          </div>
          <div className="kpi-meta">Acciaio B450C · 7.850 kg/m³</div>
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
              <OfficeStatusWarningIcon size={17} />
            ) : (
              <OfficeStatusSuccessIcon size={17} />
            )}
          </span>
          <div className="coverage-body">
            {coverageIssues.length === 0 ? (
              <span>
                <strong>Copertura Giacenza ok</strong> — scorte sufficienti per tutti i{' '}
                {stockCoverage.length} {stockCoverage.length === 1 ? 'diametro richiesto' : 'diametri richiesti'}.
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
      <div className="panel">
        <div className="panel-head">
          <div className="panel-head-left">
            <h3>{kind === 'stockDetail' ? 'Elenco Giacenza' : 'Elenco Richiesta'}</h3>
            <DiameterFilter
              rows={rows}
              selectedDiameter={selectedDiameter}
              onSelectDiameter={setSelectedDiameter}
              id={`diameter-filter-${kind}`}
            />
          </div>

          <button
            className="btn ghost small"
            type="button"
            onClick={onOpenSort}
            title={`Ordina ${kind === 'stockDetail' ? 'Giacenza' : 'Richiesta'}`}
            aria-label="Ordina tabella"
          >
            <OfficeSortAZIcon size={17} />
            <span>Ordina</span>
          </button>
        </div>

        <div className="panel-body">
          <div className="table-wrap">
            <table className="data-table master-table">
              <colgroup>
                <col className="dia" />
                <col className="qty" />
                <col className="length" />
                <col className="weight" />
                <col className="action" />
              </colgroup>
              <thead>
                <tr>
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
                  <th>
                    <button
                      className="header-clear"
                      type="button"
                      onClick={handleHeaderClearClick}
                      disabled={isTableEmpty}
                      aria-label="Svuota tabella"
                      title={
                        isTableEmpty
                          ? 'Tabella già vuota'
                          : isFiltered
                          ? `Elimina elementi Ø ${selectedDiameter} mm`
                          : 'Svuota tabella'
                      }
                    >
                      <OfficeTrashIcon size={15} />
                    </button>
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

                  return (
                    <tr key={r.id}>
                      <td>
                        <select
                          className={`cell-select ${isFiltered ? 'cell-input-readonly' : ''}`.trim()}
                          data-row-id={r.id}
                          data-field="diameter"
                          aria-label={`Diametro riga ${i + 1}`}
                          value={r.diameter}
                          disabled={isFiltered}
                          title={
                            isFiltered
                              ? `Diametro bloccato sul filtro Ø ${selectedDiameter} mm`
                              : 'Seleziona diametro (6–40 mm)'
                          }
                          onChange={e => handleCellChange(r.id, 'diameter', e.target.value)}
                          onKeyDown={e => handleKeyDown(e, i, 'diameter', r.id)}
                        >
                          <option value="">Ø</option>
                          {VALID_DIAMETERS.map(dia => (
                            <option key={dia} value={String(dia)}>
                              Ø {dia}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          className="cell-input"
                          type="number"
                          min="1"
                          max="10000"
                          step="1"
                          inputMode="numeric"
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
                          onPaste={handleCellPaste}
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
                          onPaste={handleCellPaste}
                        />
                      </td>
                      <td className="weight-cell">
                        <span>{rowWeight > 0 ? fmt(rowWeight) : '—'}</span>
                      </td>
                      <td className="action-cell">
                        <button
                          className="row-delete-btn"
                          type="button"
                          onClick={() => handleDeleteRow(r.id, i)}
                          aria-label={`Elimina riga ${i + 1}`}
                          title="Elimina riga"
                        >
                          <OfficeTrashIcon size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Barra aggiunta riga + scorciatoie lunghezze commerciali (6 m / 12 m) in Giacenza */}
          <div className="table-bottom-actions">
            {kind === 'stockDetail' && (
              <div className="quick-length-group" aria-label="Aggiungi barra commerciale standard">
                {STANDARD_BAR_LENGTHS.map(lenCm => (
                  <button
                    key={lenCm}
                    type="button"
                    className="btn ghost small"
                    onClick={() => handleAddRow(lenCm)}
                    title={`Aggiungi barra commerciale da ${lenCm / 100} m (${lenCm} cm)`}
                  >
                    + Barra {lenCm / 100} m
                  </button>
                ))}
              </div>
            )}

            <button
              className="btn primary small"
              type="button"
              onClick={() => handleAddRow()}
            >
              <OfficeAddCircleIcon size={16} />
              <span>Aggiungi riga</span>
            </button>
          </div>

          <div className="table-keyboard-bottom-spacer" aria-hidden="true" />
        </div>
      </div>

      {/* Toast Undo eliminazione riga scorribile verso destra */}
      {deletedRecord && (
        <div
          className={`undo-toast ${undoSwipe.isDragging ? 'is-swiping' : ''}`.trim()}
          role="alert"
          style={undoSwipe.style}
          {...undoSwipe.handlers}
        >
          <span>Riga eliminata</span>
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

      {/* Modale Incolla da Excel */}
      <PasteModal
        isOpen={pasteModalOpen}
        label={title}
        initialText={pasteInitialText}
        onClose={() => setPasteModalOpen(false)}
        onImportRows={handleImportPastedRows}
      />

      {/* Modale Svuota Tabella */}
      <ConfirmModal
        isOpen={clearTableModalOpen}
        title={clearModalTitle}
        message={clearModalMessage}
        confirmText="Elimina tutti"
        cancelText="Annulla"
        confirmStyle="danger"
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
