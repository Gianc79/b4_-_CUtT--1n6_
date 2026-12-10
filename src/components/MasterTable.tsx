import React, { useState, useRef, useEffect } from 'react';
import { MasterRow } from '../types';
import {
  blankMaster,
  fmt,
  intFmt,
  inputNumber,
  newId,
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
} from './OfficeIcons';
import { InfoTooltip } from './InfoTooltip';
import { useSwipeRightDismiss } from './Toast';

interface MasterTableProps {
  kind: 'stockDetail' | 'demandDetail';
  title: string;
  subtitle: React.ReactNode;
  rows: MasterRow[];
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

export const MasterTable: React.FC<MasterTableProps> = ({
  kind,
  title,
  subtitle,
  rows,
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

  // Focus management per immissione con Invio e scorrimento controllato
  const nextFocusTargetRef = useRef<{ rowId: string; field: 'diameter' | 'qty' } | null>(null);
  // Scorrimento senza focus all'aggiunta manuale di una riga (evita apertura tastiera smartphone v. 1.47)
  const lastAddedRowIdRef = useRef<string | null>(null);
  // Timestamp per prevenire salti multipli e cascate di celle su tastiere virtuali smartphone
  const lastEnterTimestampRef = useRef<number>(0);

  // Memorizzazione valore precedente per ripristino in caso di diametro errato
  const cellPreviousValuesRef = useRef<Record<string, string>>({});

  // Modali in-app
  const [invalidDiaModalOpen, setInvalidDiaModalOpen] = useState(false);
  const [clearTableModalOpen, setClearTableModalOpen] = useState(false);
  const [duplicateCandidate, setDuplicateCandidate] = useState<DuplicateCandidate | null>(null);

  // Undo eliminazione riga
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

  // Assistente allo scorrimento stabile: su smartphone lascia gestire l'animazione dolce a useKeyboardScroll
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
    const topSafe = 65;
    const bottomSafe = vh * 0.25;

    // Se la cella è già comodamente visibile nell'area utile, NON effettuare alcuno scroll
    if (rect.top >= topSafe && rect.bottom <= vh - bottomSafe) {
      return;
    }

    // Altrimenti avvicinala con scorrimento dolce e stabile al bordo più vicino senza oscillazioni
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  };

  // Spostamento tabella all'aggiunta di una nuova riga (con focus alla cella successiva 'qty' se filtro diametro attivo)
  useEffect(() => {
    if (nextFocusTargetRef.current) {
      const { rowId, field } = nextFocusTargetRef.current;
      const targetInput = document.querySelector<HTMLInputElement>(
        `input[data-row-id="${rowId}"][data-field="${field}"]`
      );
      if (targetInput) {
        try {
          targetInput.focus({ preventScroll: true });
        } catch (_) {
          targetInput.focus();
        }
        try {
          targetInput.select();
        } catch (_) {}
        setTimeout(() => {
          scrollElementIntoWorkArea(targetInput);
        }, 30);
      }
      nextFocusTargetRef.current = null;
    } else if (lastAddedRowIdRef.current) {
      const addedRowId = lastAddedRowIdRef.current;
      const addedRowEl = document
        .querySelector<HTMLInputElement>(`input[data-row-id="${addedRowId}"]`)
        ?.closest('tr');
      if (addedRowEl) {
        addedRowEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      }
      lastAddedRowIdRef.current = null;
    }
  }, [rows]);

  // Calcolo statistiche dinamiche (affiancate orizzontalmente)
  const isFiltered = selectedDiameter !== 'all';
  const effectiveRows = rows.filter(r => {
    if (!isFiltered) return true;
    return inputNumber(r.diameter) === selectedDiameter;
  });

  let statsMeters = 0;
  let statsWeight = 0;
  let statsPieces = 0;

  for (const r of effectiveRows) {
    const q = inputNumber(r.qty);
    const l = inputNumber(r.length);
    const d = inputNumber(r.diameter);
    if (validDiameter(d) && q && l && q > 0 && l > 0) {
      const m = (q * l) / 100;
      statsMeters += m;
      statsPieces += q;
      statsWeight += m * unitWeight(d!);
    }
  }

  // Gestione modifiche cella
  const handleCellChange = (id: string, field: 'diameter' | 'qty' | 'length', val: string) => {
    // Se c'è un filtro diametri attivo, il diametro è bloccato e non può essere sovrascritto (v. 1.42)
    if (field === 'diameter' && isFiltered) return;
    const updated = rows.map(r => (r.id === id ? { ...r, [field]: val } : r));
    onChangeRows(updated);
  };

  // Seleziona tutto il contenuto al clic/focus senza forzare scorrimenti bruschi
  const handleCellFocus = (
    e: React.FocusEvent<HTMLInputElement>,
    id: string,
    field: 'diameter' | 'qty' | 'length',
    currentVal: string
  ) => {
    document.body.classList.add('keyboard-input-open');
    cellPreviousValuesRef.current[`${id}_${field}`] = currentVal;
    try {
      e.target.select();
    } catch (_) {}
  };

  const handleCellBlur = (id: string, field: 'diameter' | 'qty' | 'length', rawVal: string) => {
    setTimeout(() => {
      if (!document.activeElement || document.activeElement.tagName !== 'INPUT') {
        document.body.classList.remove('keyboard-input-open');
      }
    }, 150);

    const trimmed = rawVal.trim();
    const prevVal = cellPreviousValuesRef.current[`${id}_${field}`] || '';

    if (trimmed === '') return;

    const value = inputNumber(trimmed);

    if (field === 'diameter') {
      if (!validDiameter(value)) {
        const updated = rows.map(r => (r.id === id ? { ...r, diameter: prevVal } : r));
        onChangeRows(updated);
        setInvalidDiaModalOpen(true);
        return;
      }
    } else if (field === 'qty') {
      if (!Number.isInteger(value) || value! < 1 || value! > 10000) {
        const updated = rows.map(r => (r.id === id ? { ...r, qty: prevVal } : r));
        onChangeRows(updated);
        onToast('Quantità non valida');
        return;
      }
    } else if (field === 'length') {
      if (!Number.isInteger(value) || value! < 1 || value! > 1200) {
        const updated = rows.map(r => (r.id === id ? { ...r, length: prevVal } : r));
        onChangeRows(updated);
        onToast('Lunghezza non valida');
        return;
      }
    }

    const normalized = String(value);
    const updated = rows.map(r => (r.id === id ? { ...r, [field]: normalized } : r));
    onChangeRows(updated);

    checkDuplicates(id, updated);
  };

  // Controllo duplicati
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
    // Se l'utente preme Annulla, viene svuotata la riga (tranne il diametro), ma non eliminata (v. 1.42)
    const updated = rows.map(r => {
      if (r.id === sourceRowId) {
        return { ...r, qty: '', length: '' };
      }
      return r;
    });
    onChangeRows(updated);
    setDuplicateCandidate(null);
  };

  // 6) Navigazione tastiera (Invio): stabile, con debounce contro cascata ed evitando scorrimenti tra celle della stessa riga
  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIndex: number,
    field: 'diameter' | 'qty' | 'length',
    rowId: string
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();

      // Debounce contro invii multipli/a raffica tipici delle tastiere software smartphone
      const now = Date.now();
      if (now - lastEnterTimestampRef.current < 200) {
        return;
      }
      lastEnterTimestampRef.current = now;

      if (field === 'diameter') {
        const nextInput = document.querySelector<HTMLInputElement>(
          `input[data-row-id="${rowId}"][data-field="qty"]`
        );
        if (nextInput) {
          setTimeout(() => {
            try {
              nextInput.focus({ preventScroll: true });
            } catch (_) {
              nextInput.focus();
            }
            try {
              nextInput.select();
            } catch (_) {}
          }, 30);
        }
      } else if (field === 'qty') {
        const nextInput = document.querySelector<HTMLInputElement>(
          `input[data-row-id="${rowId}"][data-field="length"]`
        );
        if (nextInput) {
          setTimeout(() => {
            try {
              nextInput.focus({ preventScroll: true });
            } catch (_) {
              nextInput.focus();
            }
            try {
              nextInput.select();
            } catch (_) {}
          }, 30);
        }
      } else if (field === 'length') {
        // Riga successiva: controlla visibilità ed evita oscillazioni
        if (rowIndex < effectiveRows.length - 1) {
          const nextRow = effectiveRows[rowIndex + 1];
          const nextInput = document.querySelector<HTMLInputElement>(
            `input[data-row-id="${nextRow.id}"][data-field="diameter"]`
          );
          if (nextInput) {
            setTimeout(() => {
              try {
                nextInput.focus({ preventScroll: true });
              } catch (_) {
                nextInput.focus();
              }
              try {
                nextInput.select();
              } catch (_) {}
              scrollElementIntoWorkArea(nextInput);
            }, 30);
          }
        } else {
          // Ultima riga: aggiungi nuova riga e passa il focus alla cella successiva (qty) se c'è un filtro attivo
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

  // Aggiungi riga manuale (v. 1.47): precompila Ø con il filtro attivo senza attivare focus/tastiera smartphone
  const handleAddRow = () => {
    const activeEl = document.activeElement;
    if (activeEl instanceof HTMLInputElement || activeEl instanceof HTMLTextAreaElement) {
      activeEl.blur();
    }
    const newRow = blankMaster();
    if (isFiltered) {
      newRow.diameter = String(selectedDiameter);
    }
    nextFocusTargetRef.current = null;
    lastAddedRowIdRef.current = newRow.id;
    onChangeRows([...rows, newRow]);
  };

  // Eliminazione riga con Undo Toast (v. 1.41: nessun popup se mancano sia Nr. che L)
  const handleDeleteRow = (id: string, index: number) => {
    const targetRow = rows.find(r => r.id === id);
    if (!targetRow) return;

    // Se non ha valori nei campi [Nr.] e [L], non mostrare il popup dell'elemento rimosso (v. 1.41)
    const hasMeaningfulValues =
      targetRow.qty.trim() !== '' || targetRow.length.trim() !== '';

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

  // Verifica se la tabella è vuota (nessuna riga o righe prive di valori nei campi Nr. e L)
  const isTableEmpty =
    effectiveRows.length === 0 ||
    effectiveRows.every(r => !r.qty.trim() && !r.length.trim());

  // Svuota tabella con filtro attivo o generale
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
    if (isTableEmpty) {
      return;
    }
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

  return (
    <section className="page active" id={`page-${kind}`}>
      {/* 1) Testata: Titolo + icona info a sinistra, 2 icone XLS ufficiali a destra (v. 1.46) */}
      <div className="section-head section-head-with-xls-icons">
        <div className="section-head-text">
          <div className="section-title-with-info">
            <h2>{title}</h2>
            <InfoTooltip content={subtitle} label={`Informazioni su ${title}`} />
          </div>
        </div>

        {/* 2 icone XLS in stile barra superiore all'altezza del titolo (v. 1.47) */}
        <div className="section-head-actions-xls">
          <button
            className="xls-action-icon-btn"
            type="button"
            onClick={handleImportClick}
            title="Importa da Excel (.xlsx)"
            aria-label="Importa da Excel"
          >
            <OfficeExcelImportIcon size={26} />
          </button>
          <button
            className="xls-action-icon-btn"
            type="button"
            onClick={onExportXls}
            title="Esporta in Excel (.xlsx)"
            aria-label="Esporta in Excel"
          >
            <OfficeExcelExportIcon size={26} />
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

      {/* 3) Widgets SVILUPPO COMPLESSIVO e PESO TOTALE racchiusi in un widget/riquadro (v. 1.46) */}
      <div className="widget-card kpis-widget-card">
        <div className="kpis-modern-3d master-kpis-3d">
          <div className="kpi-card-3d">
            <div className="kpi-label-3d">
              {isFiltered
                ? `Sviluppo Barre Ø ${selectedDiameter}`
                : 'Sviluppo Complessivo'}
            </div>
            <div className="kpi-value-3d">
              {fmt(statsMeters)} <span className="kpi-unit-inline">m</span>
            </div>
            <div className="kpi-sub-3d">
              {isFiltered ? `${intFmt(statsPieces)} pezzi` : `${intFmt(statsPieces)} pezzi totali`}
            </div>
          </div>

          <div className="kpi-card-3d accent-green-3d">
            <div className="kpi-label-3d">
              {isFiltered
                ? `Peso Barre Ø ${selectedDiameter}`
                : 'Peso Totale'}
            </div>
            <div className="kpi-value-3d">
              {fmt(statsWeight)} <span className="kpi-unit-inline">kg</span>
            </div>
            <div className="kpi-sub-3d">Acciaio B450C</div>
          </div>
        </div>
      </div>

      {/* Pannello Principale Tabella */}
      <div className="panel master-table-panel">
        {/* 4) Intestazione: Titolo + Filtro Diametri a tendina a sinistra e Tasto Ordina a destra (v. 1.47) */}
        <div className="panel-head master-head-with-sort-right">
          <div className="master-head-title-filter">
            <h3>{kind === 'stockDetail' ? 'Elenco Giacenza' : 'Elenco Richiesta'}</h3>
            <DiameterFilter
              rows={rows}
              selectedDiameter={selectedDiameter}
              onSelectDiameter={setSelectedDiameter}
              id={`diameter-filter-${kind}`}
            />
          </div>

          {/* 4) Pulsante Ordina con l'icona ufficiale fornita (Ordina.jpg) */}
          <button
            className="btn-sort-icon-trigger"
            type="button"
            onClick={onOpenSort}
            title={`Ordina ${kind === 'stockDetail' ? 'Giacenza' : 'Richiesta'}`}
            aria-label="Ordina tabella"
          >
            <OfficeSortAZIcon size={36} />
          </button>
        </div>

        <div className="panel-body">
          <div className="table-wrap">
            <table className="master-table">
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
                    <span className="th-line2">[mm]</span>
                  </th>
                  <th>
                    <span className="th-line1">Numero</span>
                    <span className="th-line2">[nr]</span>
                  </th>
                  <th>
                    <span className="th-line1">Lunghezza</span>
                    <span className="th-line2">[cm]</span>
                  </th>
                  <th>
                    <span className="th-line1">Peso</span>
                    <span className="th-line2">[kg]</span>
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
                      <OfficeTrashIcon size={17} />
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
                        <input
                          className={`cell-input ${isFiltered ? 'cell-input-readonly' : ''}`.trim()}
                          type="number"
                          min="6"
                          max="40"
                          step="2"
                          inputMode="numeric"
                          data-row-id={r.id}
                          data-field="diameter"
                          aria-label={`Diametro riga ${i + 1}`}
                          value={r.diameter}
                          placeholder="Ø"
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          readOnly={isFiltered}
                          tabIndex={isFiltered ? -1 : 0}
                          title={isFiltered ? `Diametro bloccato sul filtro Ø ${selectedDiameter} mm (non modificabile)` : undefined}
                          onContextMenu={e => e.preventDefault()}
                          onFocus={e => {
                            if (isFiltered) return;
                            handleCellFocus(e, r.id, 'diameter', e.target.value);
                          }}
                          onChange={e => handleCellChange(r.id, 'diameter', e.target.value)}
                          onBlur={e => handleCellBlur(r.id, 'diameter', e.target.value)}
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
                          data-row-id={r.id}
                          data-field="qty"
                          aria-label={`Numero riga ${i + 1}`}
                          value={r.qty}
                          placeholder="Nr."
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          onContextMenu={e => e.preventDefault()}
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
                          data-row-id={r.id}
                          data-field="length"
                          aria-label={`Lunghezza in centimetri riga ${i + 1}`}
                          value={r.length}
                          placeholder="cm"
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          onContextMenu={e => e.preventDefault()}
                          onFocus={e => handleCellFocus(e, r.id, 'length', e.target.value)}
                          onChange={e => handleCellChange(r.id, 'length', e.target.value)}
                          onBlur={e => handleCellBlur(r.id, 'length', e.target.value)}
                          onKeyDown={e => handleKeyDown(e, i, 'length', r.id)}
                        />
                      </td>
                      <td className="weight-cell">
                        <span>{rowWeight > 0 ? fmt(rowWeight) : '—'}</span>
                      </td>
                      <td className="action-cell">
                        <button
                          className="icon-btn"
                          type="button"
                          onClick={() => handleDeleteRow(r.id, i)}
                          aria-label={`Elimina riga ${i + 1}`}
                          title="Elimina riga"
                        >
                          <OfficeTrashIcon size={18} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="table-bottom-actions">
            <button
              className="btn primary small"
              type="button"
              onClick={handleAddRow}
            >
              <OfficeAddCircleIcon size={17} />
              <span>Aggiungi Riga</span>
            </button>
          </div>

          {/* Spaziatore inferiore per consentire lo scorrimento completo sopra la tastiera dello smartphone */}
          <div className="table-keyboard-bottom-spacer" aria-hidden="true" />
        </div>
      </div>

      {/* Toast Annulla (Undo) compatto e scorribile verso destra per chiusura anticipata (v. 1.46) */}
      {deletedRecord && (
        <div
          className={`undo-delete-toast-spesa ${undoSwipe.isDragging ? 'is-swiping' : ''}`.trim()}
          role="alert"
          style={undoSwipe.style}
          {...undoSwipe.handlers}
        >
          <span className="undo-toast-text-spesa">
            Riga eliminata
          </span>
          <button
            type="button"
            className="undo-btn-spesa"
            onClick={handleUndoDelete}
            title="Annulla eliminazione"
          >
            <OfficeUndoIcon size={18} />
            <span>Annulla</span>
          </button>
        </div>
      )}

      {/* Modale Diametro Non Valido */}
      <ConfirmModal
        isOpen={invalidDiaModalOpen}
        title="Diametro non valido"
        message="Sono ammessi solo numeri pari da 6 a 40."
        confirmText="OK"
        showCancel={false}
        onConfirm={() => setInvalidDiaModalOpen(false)}
      />

      {/* Modale Svuota Tabella / Elimina elementi diametro (v. 1.47: senza X e senza clic esterno) */}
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

      {/* Modale Duplicato (v. 1.42) */}
      <ConfirmModal
        isOpen={duplicateCandidate !== null}
        title="Elemento già presente in tabella"
        message="La stessa lunghezza è già presente in tabella e la quantità verrà quindi sommata."
        confirmText="OK"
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
