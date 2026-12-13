import React, { useState, useMemo, useRef, useEffect } from 'react';
import { OperationalRow, OptimizationResult } from '../types';
import { fmt, intFmt, resultKey, unitWeight } from '../utils/math';
import { buildOperationalPlan } from '../utils/optimizer';
import { SCRAP_PRESELECT_THRESHOLDS } from '../utils/constants';
import { CutDiagramBar } from './CutDiagramBar';
import { ConfirmModal } from './ConfirmModal';
import { ExportPlanModal } from './ExportPlanModal';
import {
  HeaderCheckboxFilter,
  HeaderCheckboxFilterOption,
} from './HeaderCheckboxFilter';
import {
  exportDiagramsAsPng,
  exportDiagramsAsPdf,
  downloadDiagramsPdf,
} from '../utils/exportDiagramsImage';
import { InfoTooltip } from './InfoTooltip';
import {
  OfficeExportPrintIcon,
  OfficeUndoIcon,
  OfficePlayOptimizeIcon,
  OfficeOptimizeIcon,
  OfficeStatusSuccessIcon,
  OfficeStatusWarningIcon,
  OfficeTableViewIcon,
  OfficeDiagramViewIcon,
} from './OfficeIcons';

export interface SelectedStockItem {
  source: 'remaining' | 'scrap';
  sourceIndex: number;
  diameter: number;
  length: number;
  qty: number;
}

interface ResultsViewProps {
  result: OptimizationResult | null;
  projectName?: string;
  steelSpecificWeight?: number;
  activeFilterDiameters?: number[];
  onClearActiveFilter?: () => void;
  completedOperationKeys?: string[];
  onToggleOperationComplete?: (opKey: string) => void;
  onResetCompletedOperations?: () => void;
  onOptimize: () => void;
  onUndoOptimize?: () => void;
  canUndoOptimize?: boolean;
  staleResultsMessage?: string | null;
  onClearResult?: () => void;
  onExportPlan: () => void;
  onUpdateDemand?: () => void;
  onUpdateStock: (selected: SelectedStockItem[]) => void;
  onToast?: (msg: string) => void;
}

export function getOperationKey(op: OperationalRow, idx: number): string {
  return `${op.barId}_${op.diameter}_${op.barUnits}_${op.cutLength}_${op.cutCount}_${op.isRecovery ? 'r' : 'o'}_${idx}`;
}

export const ResultsView: React.FC<ResultsViewProps> = ({
  result,
  projectName,
  activeFilterDiameters = [],
  onClearActiveFilter,
  completedOperationKeys = [],
  onToggleOperationComplete,
  onResetCompletedOperations,
  onOptimize,
  onUndoOptimize,
  canUndoOptimize = false,
  staleResultsMessage = null,
  onClearResult,
  onExportPlan,
  onUpdateStock,
  onToast,
  steelSpecificWeight,
}) => {
  const [displayMode, setDisplayMode] = useState<'table' | 'visual'>('table');
  const [planSelectedDias, setPlanSelectedDias] = useState<number[]>([]);
  const [planSelectedIds, setPlanSelectedIds] = useState<number[]>([]);
  const [usedBarsSelectedDias, setUsedBarsSelectedDias] = useState<number[]>([]);
  const [unmetSelectedDias, setUnmetSelectedDias] = useState<number[]>([]);
  const [scrapsSelectedDias, setScrapsSelectedDias] = useState<number[]>([]);
  const planPanelHeadRef = useRef<HTMLDivElement>(null);
  const [planHeadHeight, setPlanHeadHeight] = useState(46);
  const [selectedStockKeys, setSelectedStockKeys] = useState<Set<string>>(new Set());
  const [confirmStockModalOpen, setConfirmStockModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [alertModalMessage, setAlertModalMessage] = useState<string | null>(null);

  const has = !!(result && Array.isArray(result.patterns));

  // Azzera eventuali filtri locali quando cambia il risultato di ottimizzazione
  useEffect(() => {
    setPlanSelectedDias([]);
    setPlanSelectedIds([]);
    setUsedBarsSelectedDias([]);
    setUnmetSelectedDias([]);
    setScrapsSelectedDias([]);
  }, [result]);

  // Misura dinamica dell'altezza della fascia "Piano Operativo di Taglio" per agganciare perfettamente la progress bar sticky
  useEffect(() => {
    const headEl = planPanelHeadRef.current;
    if (!headEl) return;

    const updateHeight = () => {
      const h = Math.round(headEl.getBoundingClientRect().height);
      if (h > 0) setPlanHeadHeight(h);
    };

    updateHeight();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateHeight);
      observer.observe(headEl);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, [has]);

  // Memoizza il piano operativo ed evita ricalcoli superflui a ogni click su checkbox o tab
  const operationalPlan = useMemo(() => {
    if (!has || !result) return { cuts: [], rows: [] };
    return buildOperationalPlan(result);
  }, [has, result]);

  const completedSet = useMemo(
    () => new Set(completedOperationKeys),
    [completedOperationKeys]
  );

  const planDiaOptions = useMemo<HeaderCheckboxFilterOption[]>(() => {
    const counts = new Map<number, number>();
    for (const r of operationalPlan.rows) {
      counts.set(r.diameter, (counts.get(r.diameter) || 0) + 1);
    }
    for (const d of planSelectedDias) {
      if (!counts.has(d)) counts.set(d, 0);
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([dia, count]) => ({
        value: dia,
        label: `Ø ${dia} mm`,
        count,
      }));
  }, [operationalPlan.rows, planSelectedDias]);

  const planIdOptions = useMemo<HeaderCheckboxFilterOption[]>(() => {
    const allowedDias = planSelectedDias.length > 0 ? new Set(planSelectedDias) : null;
    const counts = new Map<number, number>();
    for (const r of operationalPlan.rows) {
      if (allowedDias && !allowedDias.has(r.diameter)) continue;
      counts.set(r.barId, (counts.get(r.barId) || 0) + 1);
    }
    for (const id of planSelectedIds) {
      if (!counts.has(id)) counts.set(id, 0);
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([id, count]) => ({
        value: id,
        label: `ID ${id}`,
        count,
      }));
  }, [operationalPlan.rows, planSelectedDias, planSelectedIds]);

  const isPlanFiltered = planSelectedDias.length > 0 || planSelectedIds.length > 0;

  // Filtro attivo sui risultati del Piano Operativo (diametri + ID barre, selezione multipla)
  const filteredOperationsWithIndex = useMemo(() => {
    const allowedDias = planSelectedDias.length > 0 ? new Set(planSelectedDias) : null;
    const allowedIds = planSelectedIds.length > 0 ? new Set(planSelectedIds) : null;
    return operationalPlan.rows
      .map((op, idx) => ({ op, idx, key: getOperationKey(op, idx) }))
      .filter(({ op }) => {
        if (allowedDias && !allowedDias.has(op.diameter)) return false;
        if (allowedIds && !allowedIds.has(op.barId)) return false;
        return true;
      });
  }, [operationalPlan.rows, planSelectedDias, planSelectedIds]);

  const filteredCuts = useMemo(() => {
    if (planSelectedDias.length === 0) return operationalPlan.cuts;
    const allowedDias = new Set(planSelectedDias);
    return operationalPlan.cuts.filter(c => allowedDias.has(c.diameter));
  }, [operationalPlan.cuts, planSelectedDias]);

  const stockOptions = useMemo<SelectedStockItem[]>(() => {
    if (!has || !result) return [];
    return result.scraps
      .map((x, i) => ({
        source: 'scrap' as const,
        sourceIndex: i,
        diameter: x.diameter,
        qty: x.qty,
        length: x.length,
      }))
      .sort((a, b) => a.diameter - b.diameter || b.length - a.length);
  }, [has, result]);

  const usedBarsDiaOptions = useMemo<HeaderCheckboxFilterOption[]>(() => {
    if (!has || !result) return [];
    const counts = new Map<number, number>();
    for (const x of result.usedByLength) {
      counts.set(x.diameter, (counts.get(x.diameter) || 0) + 1);
    }
    for (const d of usedBarsSelectedDias) {
      if (!counts.has(d)) counts.set(d, 0);
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([dia, count]) => ({
        value: dia,
        label: `Ø ${dia} mm`,
        count,
      }));
  }, [has, result, usedBarsSelectedDias]);

  const filteredUsedByLength = useMemo(() => {
    if (!has || !result) return [];
    const allowed = usedBarsSelectedDias.length > 0 ? new Set(usedBarsSelectedDias) : null;
    return [...result.usedByLength]
      .filter(x => !allowed || allowed.has(x.diameter))
      .sort(
        (a, b) =>
          Number(b.diameter) - Number(a.diameter) ||
          Number(b.length) - Number(a.length)
      );
  }, [has, result, usedBarsSelectedDias]);

  const unmetDiaOptions = useMemo<HeaderCheckboxFilterOption[]>(() => {
    if (!has || !result) return [];
    const counts = new Map<number, number>();
    for (const x of result.unmet) {
      counts.set(x.diameter, (counts.get(x.diameter) || 0) + 1);
    }
    for (const d of unmetSelectedDias) {
      if (!counts.has(d)) counts.set(d, 0);
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([dia, count]) => ({
        value: dia,
        label: `Ø ${dia} mm`,
        count,
      }));
  }, [has, result, unmetSelectedDias]);

  const filteredUnmet = useMemo(() => {
    if (!has || !result) return [];
    const allowed = unmetSelectedDias.length > 0 ? new Set(unmetSelectedDias) : null;
    return result.unmet.filter(x => !allowed || allowed.has(x.diameter));
  }, [has, result, unmetSelectedDias]);

  const scrapsDiaOptions = useMemo<HeaderCheckboxFilterOption[]>(() => {
    const counts = new Map<number, number>();
    for (const x of stockOptions) {
      counts.set(x.diameter, (counts.get(x.diameter) || 0) + 1);
    }
    for (const d of scrapsSelectedDias) {
      if (!counts.has(d)) counts.set(d, 0);
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([dia, count]) => ({
        value: dia,
        label: `Ø ${dia} mm`,
        count,
      }));
  }, [stockOptions, scrapsSelectedDias]);

  const filteredStockOptions = useMemo(() => {
    if (scrapsSelectedDias.length === 0) return stockOptions;
    const allowed = new Set(scrapsSelectedDias);
    return stockOptions.filter(x => allowed.has(x.diameter));
  }, [stockOptions, scrapsSelectedDias]);

  const totals = useMemo(() => {
    if (!has || !result) {
      return {
        usedWeight: 0,
        diaList: '',
        totalUsedBarsPieces: 0,
        totalUsedBarsMeters: 0,
        totalUsedBarsWeight: 0,
        totalUnmetPieces: 0,
        totalUnmetMeters: 0,
        totalUnmetWeight: 0,
        totalScrapPieces: 0,
        totalScrapMeters: 0,
        totalScrapWeight: 0,
      };
    }

    const usedWeight = (result.usedByLength || []).reduce(
      (sum, x) => sum + x.qty * (x.length / 100) * unitWeight(x.diameter, steelSpecificWeight),
      0
    );
    const diaList = (
      result.diameters ||
      Array.from(new Set((result.initialDemand || []).map(x => x.diameter)))
    ).join(', ');

    const totalUsedBarsPieces = filteredUsedByLength.reduce((sum, x) => sum + x.qty, 0);
    const totalUsedBarsMeters = filteredUsedByLength.reduce(
      (sum, x) => sum + x.qty * (x.length / 100),
      0
    );
    const totalUsedBarsWeight = filteredUsedByLength.reduce(
      (sum, x) => sum + x.qty * (x.length / 100) * unitWeight(x.diameter, steelSpecificWeight),
      0
    );

    const totalUnmetPieces = filteredUnmet.reduce((sum, x) => sum + x.remaining, 0);
    const totalUnmetMeters = filteredUnmet.reduce(
      (sum, x) => sum + x.remaining * (x.length / 100),
      0
    );
    const totalUnmetWeight = filteredUnmet.reduce(
      (sum, x) =>
        sum + x.remaining * (x.length / 100) * unitWeight(x.diameter, steelSpecificWeight),
      0
    );

    const totalScrapPieces = filteredStockOptions.reduce((sum, x) => sum + x.qty, 0);
    const totalScrapMeters = filteredStockOptions.reduce(
      (sum, x) => sum + x.qty * (x.length / 100),
      0
    );
    const totalScrapWeight = filteredStockOptions.reduce(
      (sum, x) => sum + x.qty * (x.length / 100) * unitWeight(x.diameter, steelSpecificWeight),
      0
    );

    return {
      usedWeight,
      diaList,
      totalUsedBarsPieces,
      totalUsedBarsMeters,
      totalUsedBarsWeight,
      totalUnmetPieces,
      totalUnmetMeters,
      totalUnmetWeight,
      totalScrapPieces,
      totalScrapMeters,
      totalScrapWeight,
    };
  }, [has, result, filteredUsedByLength, filteredUnmet, filteredStockOptions, steelSpecificWeight]);

  const planTotals = useMemo(() => {
    if (!has || !result) {
      return {
        usedBars: 0,
        usedMeters: 0,
        scrapMeters: 0,
        cutTotals: [] as number[],
        usedWeight: 0,
      };
    }
    if (!isPlanFiltered) {
      return {
        usedBars: result.usedBars,
        usedMeters: result.usedMeters,
        scrapMeters: result.scrapMeters,
        cutTotals: filteredCuts.map(d => d.fulfilled),
        usedWeight: totals.usedWeight,
      };
    }
    const seenIds = new Set<number>();
    let usedBars = 0;
    let usedMeters = 0;
    let scrapMeters = 0;
    let usedWeight = 0;
    const cutTotals = new Array<number>(filteredCuts.length).fill(0);

    for (const { op } of filteredOperationsWithIndex) {
      if (!seenIds.has(op.barId)) {
        seenIds.add(op.barId);
        usedBars += op.barCount;
      }
      usedMeters += op.barCount * ((op.barUnits - op.recoveryUnits) / 100);
      scrapMeters += op.barCount * (op.scrapUnits / 100);
      const allocatedCm =
        op.cutLength * op.cutCount + (op.recoveryUnits === 0 ? op.scrapUnits : 0);
      usedWeight +=
        (allocatedCm / 100) * unitWeight(op.diameter, steelSpecificWeight) * op.barCount;
      filteredCuts.forEach((d, cidx) => {
        if (op.cutKey === resultKey(d.diameter, d.length)) {
          cutTotals[cidx] += op.barCount * op.cutCount;
        }
      });
    }

    return { usedBars, usedMeters, scrapMeters, cutTotals, usedWeight };
  }, [
    has,
    result,
    isPlanFiltered,
    filteredOperationsWithIndex,
    filteredCuts,
    totals.usedWeight,
    steelSpecificWeight,
  ]);

  const getItemKey = (item: SelectedStockItem) => `scrap_${item.sourceIndex}`;

  const handleToggleStockItem = (item: SelectedStockItem) => {
    const key = getItemKey(item);
    setSelectedStockKeys(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleToggleAllStock = (visibleKeys: string[], allChecked: boolean) => {
    setSelectedStockKeys(prev => {
      const next = new Set(prev);
      if (allChecked) {
        visibleKeys.forEach(k => next.delete(k));
      } else {
        visibleKeys.forEach(k => next.add(k));
      }
      return next;
    });
  };

  // Pre-selezione intelligente degli sfridi recuperabili sopra soglia (cm)
  const handleSelectScrapsAbove = (minCm: number) => {
    const matchingKeys = new Set<string>();
    filteredStockOptions.forEach(item => {
      if (item.length >= minCm) {
        matchingKeys.add(getItemKey(item));
      }
    });
    setSelectedStockKeys(matchingKeys);
    if (matchingKeys.size === 0) {
      onToast?.(`Nessuno sfrido ≥ ${minCm} cm presente`);
    } else {
      onToast?.(`Selezionati ${matchingKeys.size} tipi di sfrido ≥ ${minCm} cm`);
    }
  };

  const handleTriggerUpdateStock = () => {
    const selected = stockOptions.filter(item =>
      selectedStockKeys.has(getItemKey(item))
    );
    if (selected.length === 0) {
      setAlertModalMessage('Seleziona almeno uno sfrido dalla tabella.');
      return;
    }
    setConfirmStockModalOpen(true);
  };

  const handleConfirmStockUpdate = () => {
    const selected = stockOptions.filter(item =>
      selectedStockKeys.has(getItemKey(item))
    );
    onUpdateStock(selected);
    setSelectedStockKeys(new Set());
    setConfirmStockModalOpen(false);
  };

  const visibleStockKeys = filteredStockOptions.map(item => getItemKey(item));
  const stockAllChecked =
    visibleStockKeys.length > 0 && visibleStockKeys.every(k => selectedStockKeys.has(k));
  const stockSomeChecked =
    visibleStockKeys.some(k => selectedStockKeys.has(k)) && !stockAllChecked;

  const totalOpsCount = operationalPlan.rows.length;
  const completedOpsCount = operationalPlan.rows.filter((op, idx) =>
    completedSet.has(getOperationKey(op, idx))
  ).length;

  const fulfillmentPct = result
    ? result.allFulfilled
      ? 100
      : Math.max(0, Math.min(100, (result.fulfilledPieces / Math.max(1, result.requestedPieces)) * 100))
    : 0;
  const yieldPct =
    result && result.usedMeters > 0
      ? Math.max(0, Math.min(100, 100 - result.scrapPct))
      : 0;
  const fulfillmentRingLabel =
    fulfillmentPct >= 99.95
      ? '100%'
      : fulfillmentPct <= 0.05
      ? '0%'
      : `${fmt(fulfillmentPct, 1)}%`;
  const yieldRingLabel =
    result && result.usedMeters > 0
      ? yieldPct >= 99.95
        ? '100%'
        : `${fmt(yieldPct, 1)}%`
      : '0%';

  return (
    <section className="page active" id="page-results">
      {/* Intestazione Ottimizza */}
      <div className="section-head results-section-head">
        <div className="section-title-with-info">
          <h2>Ottimizza</h2>
          <InfoTooltip
            content={
              <>
                Piano Operativo di Taglio generato dall&apos;ottimizzazione della Giacenza.
                <br />
                Puoi stamparlo o esportarlo in formato XLS, PDF o PNG.
              </>
            }
            label="Informazioni su Ottimizza"
          />
        </div>

        <div className="optimization-actions">
          {(() => {
            const isStaleLocked = has && Boolean(staleResultsMessage);
            return (
              <>
                <button
                  className={`btn primary ${isStaleLocked ? 'is-stale-muted' : ''}`.trim()}
                  type="button"
                  id="optimizeBtn"
                  onClick={onOptimize}
                  disabled={isStaleLocked}
                  title={
                    isStaleLocked
                      ? 'Usa "Ricalcola ora" nel riquadro Piano non aggiornato'
                      : undefined
                  }
                  aria-label={
                    activeFilterDiameters.length === 1
                      ? `Esegui ottimizzazione per diametro ${activeFilterDiameters[0]} mm`
                      : activeFilterDiameters.length > 1
                      ? `Esegui ottimizzazione per ${activeFilterDiameters.length} diametri`
                      : 'Esegui ottimizzazione'
                  }
                >
                  <OfficePlayOptimizeIcon size={15} />
                  <span>
                    {activeFilterDiameters.length === 1
                      ? `Ottimizza Ø ${activeFilterDiameters[0]} mm`
                      : activeFilterDiameters.length > 1
                      ? `Ottimizza ${activeFilterDiameters.length} Ø`
                      : 'Esegui ottimizzazione'}
                  </span>
                </button>

                <button
                  type="button"
                  className={`btn ghost icon-only optimization-undo-btn ${
                    isStaleLocked ? 'is-stale-muted' : ''
                  }`.trim()}
                  onClick={onUndoOptimize}
                  disabled={!canUndoOptimize || isStaleLocked}
                  title={
                    isStaleLocked
                      ? 'Non disponibile con piano non aggiornato'
                      : canUndoOptimize
                      ? 'Annulla ultima ottimizzazione'
                      : 'Nessuna ottimizzazione da annullare'
                  }
                  aria-label="Annulla ultima ottimizzazione"
                >
                  <OfficeUndoIcon size={26} />
                </button>
              </>
            );
          })()}
        </div>
      </div>

      {/* Avviso esplicito se è attivo un filtro diametro in Giacenza o Richiesta */}
      {activeFilterDiameters.length > 0 && (
        <div className="active-filter-notice" role="status">
          <span>
            Filtro attivo: l&apos;ottimizzazione verrà eseguita solo{' '}
            {activeFilterDiameters.length === 1 ? (
              <>
                sul diametro <strong>Ø {activeFilterDiameters[0]} mm</strong>
              </>
            ) : (
              <>
                sui diametri{' '}
                <strong>{activeFilterDiameters.map(d => `Ø ${d}`).join(', ')} mm</strong>
              </>
            )}
            .
          </span>
          {onClearActiveFilter && (
            <button
              type="button"
              className="link-action-btn"
              onClick={onClearActiveFilter}
            >
              Ottimizza tutti i diametri
            </button>
          )}
        </div>
      )}

      {!has && (
        <div id="resultsEmpty" className="panel empty-hero-panel">
          <div className="empty-hero-content">
            <div className="empty-hero-icon" aria-hidden="true">
              <OfficeOptimizeIcon size={36} />
            </div>
            <h3>Nessun piano di taglio calcolato</h3>
            <p>
              Inserisci i dati nelle sezioni <strong>Giacenza</strong> e{' '}
              <strong>Richiesta</strong>, poi avvia il calcolo per generare il Piano Operativo.
            </p>
            <button className="btn primary" type="button" onClick={onOptimize}>
              <OfficePlayOptimizeIcon size={15} />
              <span>
                {activeFilterDiameters.length === 1
                  ? `Ottimizza Ø ${activeFilterDiameters[0]} mm adesso`
                  : activeFilterDiameters.length > 1
                  ? `Ottimizza ${activeFilterDiameters.length} Ø adesso`
                  : 'Esegui ottimizzazione adesso'}
              </span>
            </button>
          </div>
        </div>
      )}

      {has && result && (
        <div id="resultsContent">
          {/* Avviso piano non aggiornato (Opzione A) dopo modifiche a Giacenza/Richiesta */}
          {staleResultsMessage && (
            <div className="stale-results-banner" role="alert">
              <span className="status-banner-icon" aria-hidden="true">
                <OfficeStatusWarningIcon size={19} />
              </span>
              <div className="stale-results-body">
                <div className="status-banner-text">
                  <strong>Piano non aggiornato</strong>
                  <p>{staleResultsMessage}</p>
                </div>
                <div className="stale-results-actions">
                  <button
                    type="button"
                    className="btn xs primary"
                    onClick={onOptimize}
                  >
                    <OfficePlayOptimizeIcon size={13} />
                    <span>Ricalcola ora</span>
                  </button>
                  {onClearResult && (
                    <button
                      type="button"
                      className="btn xs ghost stale-clear-btn"
                      onClick={onClearResult}
                    >
                      Azzera piano
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Messaggio esito */}
          <div className={`status-banner ${result.allFulfilled ? 'is-success' : 'is-warning'}`}>
            <span className="status-banner-icon" aria-hidden="true">
              {result.allFulfilled ? (
                <OfficeStatusSuccessIcon size={19} />
              ) : (
                <OfficeStatusWarningIcon size={19} />
              )}
            </span>
            <div className="status-banner-text">
              <strong>
                {result.allFulfilled
                  ? 'Ottimizzazione completata'
                  : 'Ottimizzazione parziale'}
              </strong>
              <p>
                {result.allFulfilled
                  ? `Evasi tutti i ${intFmt(result.fulfilledPieces)} pezzi su ${intFmt(
                      result.requestedPieces
                    )} richiesti.`
                  : `Evasi ${intFmt(result.fulfilledPieces)} pezzi su ${intFmt(
                      result.requestedPieces
                    )}. Mancano ${intFmt(
                      result.requestedPieces - result.fulfilledPieces
                    )} pezzi a causa di esaurimento Giacenza.`}
              </p>
            </div>
          </div>

          {/* 4 KPI puliti a elevazione singola */}
          <div className="kpi-grid kpi-grid-4">
            <div className="kpi-card">
              <div className="kpi-label">Pezzi richiesti</div>
              <div className="kpi-value">{intFmt(result.requestedPieces)}</div>
              <div className="kpi-meta">Totale distinta</div>
            </div>

            <div className="kpi-card kpi-card-with-bar">
              <div className="kpi-card-top-row">
                <div className="kpi-label">Pezzi evasi</div>
                <span className="kpi-pct-value">{fulfillmentRingLabel}</span>
              </div>
              <div className="kpi-value kpi-value-good">{intFmt(result.fulfilledPieces)}</div>
              <div className="kpi-bar-footer">
                <div
                  className="kpi-progress-track is-yield"
                  role="progressbar"
                  aria-valuenow={Math.round(Math.max(0, Math.min(100, fulfillmentPct)) * 10) / 10}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Evasione ${fulfillmentRingLabel}`}
                >
                  <div
                    className="kpi-progress-fill"
                    style={{ width: `${Math.max(0, Math.min(100, fulfillmentPct))}%` }}
                  />
                </div>
                <div className="kpi-meta kpi-scrap-meta">
                  {intFmt(Math.max(0, result.requestedPieces - result.fulfilledPieces))} Pezzi residui
                </div>
              </div>
            </div>

            <div className="kpi-card kpi-card-with-bar">
              <div className="kpi-card-top-row">
                <div className="kpi-label">Resa totale</div>
                <span className="kpi-pct-value">{yieldRingLabel}</span>
              </div>
              <div className="kpi-value kpi-value-good">
                {fmt(result.usedMeters)} <span className="kpi-unit">m</span>
              </div>
              <div className="kpi-bar-footer">
                <div
                  className="kpi-progress-track is-yield"
                  role="progressbar"
                  aria-valuenow={Math.round(Math.max(0, Math.min(100, yieldPct)) * 10) / 10}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Resa ${yieldRingLabel}, sfrido ${fmt(result.scrapPct, 1)}%`}
                >
                  <div
                    className="kpi-progress-fill"
                    style={{ width: `${Math.max(0, Math.min(100, yieldPct))}%` }}
                  />
                </div>
                <div className="kpi-meta kpi-scrap-meta">
                  Sfrido {fmt(result.scrapMeters)} m
                </div>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Acciaio utilizzato</div>
              <div className="kpi-value">
                {fmt(totals.usedWeight)} <span className="kpi-unit">kg</span>
              </div>
              <div className="kpi-meta">Ø {totals.diaList || '—'} mm</div>
            </div>
          </div>

          {/* Piano Operativo di Taglio */}
          <div
            className="panel cutting-plan-panel"
            style={
              {
                '--plan-head-sticky-height': `${Math.max(0, planHeadHeight - 1)}px`,
              } as React.CSSProperties
            }
          >
            {/* Fascia 1: Titolo azzurro sfumato + Esporta compatto su singola riga */}
            <div ref={planPanelHeadRef} className="panel-head plan-panel-head">
              <div className="plan-head-top">
                <div className="section-title-with-info">
                  <h3>Piano Operativo di Taglio</h3>
                  <InfoTooltip
                    content="Sequenza cronologica con l'indicazione delle barre da usare, dei tagli da eseguire e da recuperare. Nei Diagrammi Visivi puoi spuntare le barre, man mano che vengono tagliate."
                    label="Informazioni sul Piano Operativo di Taglio"
                  />
                </div>
                <button
                  type="button"
                  className="panel-action-btn plan-export-btn"
                  onClick={() => setExportModalOpen(true)}
                  title="Esporta o Stampa il Piano di Taglio (PDF, Stampa, PNG, Excel)"
                  aria-label="Esporta o Stampa il Piano di Taglio"
                >
                  <OfficeExportPrintIcon size={26} />
                </button>
              </div>
            </div>

            {/* Fascia 2 dedicata: Switch Visualizzazione */}
            <div className="plan-toolbar-bar">
              <div className="segmented-control" role="group" aria-label="Visualizzazione piano">
                <button
                  type="button"
                  className={`segmented-btn ${displayMode === 'table' ? 'active' : ''}`}
                  onClick={() => setDisplayMode('table')}
                >
                  <OfficeTableViewIcon size={15} />
                  <span>Tabella Dati</span>
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${displayMode === 'visual' ? 'active' : ''}`}
                  onClick={() => setDisplayMode('visual')}
                >
                  <OfficeDiagramViewIcon size={15} />
                  <span>Diagrammi Visivi</span>
                </button>
              </div>
            </div>

            {/* Barra avanzamento Checklist Cantiere (visibile nei Diagrammi Visivi) */}
            {displayMode === 'visual' && totalOpsCount > 0 && onToggleOperationComplete && (
              <div className="plan-checklist-bar">
                <div className="checklist-progress-bar">
                  <div className="checklist-progress-text">
                    <span>
                      Avanzamento tagli:{' '}
                      <strong>
                        {completedOpsCount} / {totalOpsCount}
                      </strong>
                    </span>
                    {completedOpsCount > 0 && onResetCompletedOperations && (
                      <button
                        type="button"
                        className="link-action-btn"
                        onClick={onResetCompletedOperations}
                      >
                        Azzera spunte
                      </button>
                    )}
                  </div>
                  <div className="checklist-track" aria-hidden="true">
                    <div
                      className="checklist-fill"
                      style={{
                        width: `${(completedOpsCount / Math.max(1, totalOpsCount)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="panel-body">
              {displayMode === 'visual' ? (
                <div className="visual-cutting-plan">
                  {isPlanFiltered && (
                    <div className="active-filter-notice" role="status">
                      <span>
                        Filtro attivo:
                        {planSelectedIds.length > 0
                          ? ` ID ${[...planSelectedIds].sort((a, b) => a - b).join(', ')}`
                          : ''}
                        {planSelectedIds.length > 0 && planSelectedDias.length > 0 ? ' ·' : ''}
                        {planSelectedDias.length > 0
                          ? ` ${[...planSelectedDias]
                              .sort((a, b) => a - b)
                              .map(d => `Ø ${d}`)
                              .join(', ')} mm`
                          : ''}
                      </span>
                      <button
                        type="button"
                        className="link-action-btn"
                        onClick={() => {
                          setPlanSelectedIds([]);
                          setPlanSelectedDias([]);
                        }}
                      >
                        Rimuovi filtri
                      </button>
                    </div>
                  )}
                  {filteredOperationsWithIndex.length === 0 ? (
                    <div className="empty-state-inline">
                      Nessuna barra corrisponde ai filtri selezionati.
                    </div>
                  ) : (
                    filteredOperationsWithIndex.map(({ op, key }) => (
                      <CutDiagramBar
                        key={key}
                        barId={op.barId}
                        isRecovery={op.isRecovery}
                        diameter={op.diameter}
                        barUnits={op.barUnits}
                        barCount={op.barCount}
                        cutLength={op.cutLength}
                        cutCount={op.cutCount}
                        recoveryUnits={op.recoveryUnits}
                        scrapUnits={op.scrapUnits}
                        isCompleted={completedSet.has(key)}
                        onToggleCompleted={
                          onToggleOperationComplete
                            ? () => onToggleOperationComplete(key)
                            : undefined
                        }
                      />
                    ))
                  )}
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table result-table" id="outputTable">
                    <thead>
                      <tr>
                        <th className="th-filterable">
                          {operationalPlan.rows.length > 0 ? (
                            <HeaderCheckboxFilter
                              line1="ID"
                              line2="n"
                              popoverTitle="Filtra per ID"
                              options={planIdOptions}
                              selectedValues={planSelectedIds}
                              onChangeSelected={setPlanSelectedIds}
                              formatActiveLine2={ids =>
                                ids.length === 1 ? `#${ids[0]}` : `${ids.length} ID`
                              }
                              formatActiveTitle={ids => `Filtro ID attivo: ${ids.join(', ')}`}
                              emptyTitle="Filtra per uno o più ID"
                              ariaLabel="Filtra per ID"
                              unitSingular="ID"
                              unitPlural="ID"
                            />
                          ) : (
                            <>
                              <span className="th-line1">ID</span>
                              <span className="th-line2">n</span>
                            </>
                          )}
                        </th>
                        <th className="th-filterable">
                          {operationalPlan.rows.length > 0 ? (
                            <HeaderCheckboxFilter
                              line1="Ø"
                              line2="mm"
                              popoverTitle="Filtra per Diametro"
                              options={planDiaOptions}
                              selectedValues={planSelectedDias}
                              onChangeSelected={setPlanSelectedDias}
                              formatActiveLine2={dias =>
                                dias.length === 1 ? `${dias[0]} mm` : `${dias.length} Ø`
                              }
                              formatActiveTitle={dias =>
                                `Filtro diametri attivo: ${dias.map(d => `Ø ${d}`).join(', ')} mm`
                              }
                              emptyTitle="Filtra per uno o più diametri"
                              ariaLabel="Filtra per Diametro"
                              unitSingular="diametro"
                              unitPlural="diametri"
                            />
                          ) : (
                            <>
                              <span className="th-line1">Ø</span>
                              <span className="th-line2">mm</span>
                            </>
                          )}
                        </th>
                        <th>
                          <span className="th-line1">N. barre</span>
                          <span className="th-line2">nr</span>
                        </th>
                        <th>
                          <span className="th-line1">Barra</span>
                          <span className="th-line2">m</span>
                        </th>
                        <th>
                          <span className="th-line1">Recupero</span>
                          <span className="th-line2">m</span>
                        </th>
                        <th>
                          <span className="th-line1">Scarto</span>
                          <span className="th-line2">m</span>
                        </th>
                        {filteredCuts.map((d, idx) => (
                          <th key={idx} className="th-cut-col">
                            <span className="th-line1">{fmt(d.length / 100)} m</span>
                            <span className="th-line2">Ø {d.diameter}</span>
                          </th>
                        ))}
                        <th>
                          <span className="th-line1">Peso</span>
                          <span className="th-line2">kg</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOperationsWithIndex.length === 0 ? (
                        <tr>
                          <td colSpan={filteredCuts.length + 7} className="empty-state-cell">
                            Nessuna barra corrisponde ai filtri selezionati.
                          </td>
                        </tr>
                      ) : (
                        filteredOperationsWithIndex.map(({ op, key }) => {
                          const allocatedCm =
                            op.cutLength * op.cutCount +
                            (op.recoveryUnits === 0 ? op.scrapUnits : 0);
                          const allocatedWeight =
                            (allocatedCm / 100) *
                            unitWeight(op.diameter, steelSpecificWeight) *
                            op.barCount;
                          return (
                            <tr key={key}>
                              <td>
                                <span
                                  className={`table-id-badge ${
                                    op.isRecovery ? 'is-recovery' : 'is-origin'
                                  }`}
                                  title={
                                    op.isRecovery
                                      ? `Barra da recupero della barra ${op.barId}`
                                      : `Barra originaria ${op.barId}`
                                  }
                                >
                                  {op.barId}
                                </span>
                              </td>
                              <td>{intFmt(op.diameter)}</td>
                              <td>{intFmt(op.barCount)}</td>
                              <td>{fmt(op.barUnits / 100)}</td>
                              <td>{fmt(op.recoveryUnits / 100)}</td>
                              <td>{fmt(op.scrapUnits / 100)}</td>
                              {filteredCuts.map((d, cidx) => (
                                <td
                                  key={cidx}
                                  className={
                                    op.cutKey === resultKey(d.diameter, d.length)
                                      ? 'cell-cut-active'
                                      : 'cell-cut-zero'
                                  }
                                >
                                  {op.cutKey === resultKey(d.diameter, d.length)
                                    ? intFmt(op.cutCount)
                                    : '·'}
                                </td>
                              ))}
                              <td className="weight-cell">{fmt(allocatedWeight)}</td>
                            </tr>
                          );
                        })
                      )}
                      {filteredOperationsWithIndex.length > 0 && (
                        <tr className="total-row">
                          <td />
                          <td>Totale</td>
                          <td>{intFmt(planTotals.usedBars)}</td>
                          <td>{fmt(planTotals.usedMeters)}</td>
                          <td>—</td>
                          <td>{fmt(planTotals.scrapMeters)}</td>
                          {filteredCuts.map((_, cidx) => (
                            <td key={cidx}>{intFmt(planTotals.cutTotals[cidx] ?? 0)}</td>
                          ))}
                          <td>{fmt(planTotals.usedWeight)}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* 3 Pannelli Riepilogo inferiori */}
          <div className="result-grid">
            {/* 1. Riepilogo Barre Utilizzate */}
            <div className="panel result-panel">
              <div className="panel-head">
                <div>
                  <h3>Barre utilizzate</h3>
                  <p>Prelevate dalla Giacenza ed avviate al taglio.</p>
                </div>
              </div>
              <div className="panel-body">
                <div className="table-wrap">
                  <table className="data-table result-table">
                    <thead>
                      <tr>
                        <th className={result.usedByLength.length > 0 ? 'th-filterable' : undefined}>
                          {result.usedByLength.length > 0 ? (
                            <HeaderCheckboxFilter
                              line1="Ø"
                              line2="mm"
                              popoverTitle="Filtra per Diametro"
                              options={usedBarsDiaOptions}
                              selectedValues={usedBarsSelectedDias}
                              onChangeSelected={setUsedBarsSelectedDias}
                              formatActiveLine2={dias =>
                                dias.length === 1 ? `${dias[0]} mm` : `${dias.length} Ø`
                              }
                              formatActiveTitle={dias =>
                                `Filtro diametri attivo: ${dias.map(d => `Ø ${d}`).join(', ')} mm`
                              }
                              emptyTitle="Filtra Barre utilizzate per uno o più diametri"
                              ariaLabel="Filtra Barre utilizzate per Diametro"
                              unitSingular="diametro"
                              unitPlural="diametri"
                            />
                          ) : (
                            <>
                              <span className="th-line1">Ø</span>
                              <span className="th-line2">mm</span>
                            </>
                          )}
                        </th>
                        <th>
                          <span className="th-line1">Nr.</span>
                          <span className="th-line2">pz</span>
                        </th>
                        <th>
                          <span className="th-line1">Barra</span>
                          <span className="th-line2">m</span>
                        </th>
                        <th>
                          <span className="th-line1">Peso</span>
                          <span className="th-line2">kg</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsedByLength.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="empty-state-cell">
                            {result.usedByLength.length === 0
                              ? 'Nessuna barra utilizzata.'
                              : 'Nessuna barra corrisponde ai diametri selezionati.'}
                          </td>
                        </tr>
                      ) : (
                        filteredUsedByLength.map((x, idx) => (
                          <tr key={`${x.diameter}_${x.length}_${idx}`}>
                            <td>{intFmt(x.diameter)}</td>
                            <td>{intFmt(x.qty)}</td>
                            <td>{fmt(x.length / 100)}</td>
                            <td>
                              {fmt(
                                x.qty *
                                  (x.length / 100) *
                                  unitWeight(x.diameter, steelSpecificWeight)
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                      {filteredUsedByLength.length > 0 && (
                        <tr className="total-row">
                          <td>Totale</td>
                          <td>{intFmt(totals.totalUsedBarsPieces)}</td>
                          <td>{fmt(totals.totalUsedBarsMeters)}</td>
                          <td>{fmt(totals.totalUsedBarsWeight)}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 2. Richiesta Non Evasa */}
            <div className="panel result-panel">
              <div className="panel-head">
                <div>
                  <h3>Richiesta non evasa</h3>
                  <p>Tagli mancanti per esaurimento Giacenza.</p>
                </div>
              </div>
              <div className="panel-body">
                <div className="table-wrap">
                  <table className="data-table result-table">
                    <thead>
                      <tr>
                        <th className={result.unmet.length > 0 ? 'th-filterable' : undefined}>
                          {result.unmet.length > 0 ? (
                            <HeaderCheckboxFilter
                              line1="Ø"
                              line2="mm"
                              popoverTitle="Filtra per Diametro"
                              options={unmetDiaOptions}
                              selectedValues={unmetSelectedDias}
                              onChangeSelected={setUnmetSelectedDias}
                              formatActiveLine2={dias =>
                                dias.length === 1 ? `${dias[0]} mm` : `${dias.length} Ø`
                              }
                              formatActiveTitle={dias =>
                                `Filtro diametri attivo: ${dias.map(d => `Ø ${d}`).join(', ')} mm`
                              }
                              emptyTitle="Filtra Richiesta non evasa per uno o più diametri"
                              ariaLabel="Filtra Richiesta non evasa per Diametro"
                              unitSingular="diametro"
                              unitPlural="diametri"
                            />
                          ) : (
                            <>
                              <span className="th-line1">Ø</span>
                              <span className="th-line2">mm</span>
                            </>
                          )}
                        </th>
                        <th>
                          <span className="th-line1">Nr.</span>
                          <span className="th-line2">pz</span>
                        </th>
                        <th>
                          <span className="th-line1">Taglio</span>
                          <span className="th-line2">m</span>
                        </th>
                        <th>
                          <span className="th-line1">Peso</span>
                          <span className="th-line2">kg</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUnmet.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="empty-state-cell">
                            {result.unmet.length === 0
                              ? 'Richiesta completamente evasa.'
                              : 'Nessun taglio non evaso per i diametri selezionati.'}
                          </td>
                        </tr>
                      ) : (
                        filteredUnmet.map((x, i) => (
                          <tr key={`${x.diameter}_${x.length}_${i}`}>
                            <td>{intFmt(x.diameter)}</td>
                            <td>{intFmt(x.remaining)}</td>
                            <td>{fmt(x.length / 100)}</td>
                            <td>
                              {fmt(
                                x.remaining *
                                  (x.length / 100) *
                                  unitWeight(x.diameter, steelSpecificWeight)
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                      {filteredUnmet.length > 0 && (
                        <tr className="total-row">
                          <td>Totale</td>
                          <td>{intFmt(totals.totalUnmetPieces)}</td>
                          <td>{fmt(totals.totalUnmetMeters)}</td>
                          <td>{fmt(totals.totalUnmetWeight)}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 3. Sfridi recuperabili + Pre-selezione intelligente */}
            <div className="panel result-panel">
              <div className="panel-head">
                <div>
                  <h3>Sfridi</h3>
                  <p>Seleziona gli spezzoni da reintegrare in Giacenza.</p>
                </div>
              </div>
              <div className="panel-body">
                {stockOptions.length > 0 && (
                  <div className="scrap-quick-select" aria-label="Pre-selezione rapida sfridi">
                    <span className="scrap-quick-label">Seleziona:</span>
                    {SCRAP_PRESELECT_THRESHOLDS.map(cm => (
                      <button
                        key={cm}
                        type="button"
                        className="btn ghost xs scrap-threshold-btn"
                        onClick={() => handleSelectScrapsAbove(cm)}
                      >
                        ≥ {cm} cm
                      </button>
                    ))}
                  </div>
                )}

                <div className="table-wrap">
                  <table className="data-table result-table">
                    <thead>
                      <tr>
                        <th>
                          <input
                            className="table-checkbox"
                            type="checkbox"
                            checked={stockAllChecked}
                            ref={el => {
                              if (el) el.indeterminate = stockSomeChecked;
                            }}
                            onChange={() =>
                              handleToggleAllStock(visibleStockKeys, stockAllChecked)
                            }
                            disabled={filteredStockOptions.length === 0}
                            aria-label="Seleziona tutti gli sfridi"
                          />
                        </th>
                        <th className={stockOptions.length > 0 ? 'th-filterable' : undefined}>
                          {stockOptions.length > 0 ? (
                            <HeaderCheckboxFilter
                              line1="Ø"
                              line2="mm"
                              popoverTitle="Filtra per Diametro"
                              options={scrapsDiaOptions}
                              selectedValues={scrapsSelectedDias}
                              onChangeSelected={setScrapsSelectedDias}
                              formatActiveLine2={dias =>
                                dias.length === 1 ? `${dias[0]} mm` : `${dias.length} Ø`
                              }
                              formatActiveTitle={dias =>
                                `Filtro diametri attivo: ${dias.map(d => `Ø ${d}`).join(', ')} mm`
                              }
                              emptyTitle="Filtra Sfridi per uno o più diametri"
                              ariaLabel="Filtra Sfridi per Diametro"
                              unitSingular="diametro"
                              unitPlural="diametri"
                            />
                          ) : (
                            <>
                              <span className="th-line1">Ø</span>
                              <span className="th-line2">mm</span>
                            </>
                          )}
                        </th>
                        <th>
                          <span className="th-line1">Nr.</span>
                          <span className="th-line2">pz</span>
                        </th>
                        <th>
                          <span className="th-line1">Lung.</span>
                          <span className="th-line2">m</span>
                        </th>
                        <th>
                          <span className="th-line1">Peso</span>
                          <span className="th-line2">kg</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStockOptions.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="empty-state-cell">
                            {stockOptions.length === 0
                              ? 'Nessuno sfrido generato dal piano di taglio.'
                              : 'Nessuno sfrido corrisponde ai diametri selezionati.'}
                          </td>
                        </tr>
                      ) : (
                        filteredStockOptions.map(x => {
                          const itemKey = getItemKey(x);
                          const isChecked = selectedStockKeys.has(itemKey);
                          const w =
                            x.qty * (x.length / 100) * unitWeight(x.diameter, steelSpecificWeight);
                          return (
                            <tr key={itemKey} className={isChecked ? 'row-selected' : ''}>
                              <td>
                                <input
                                  className="table-checkbox"
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => handleToggleStockItem(x)}
                                  aria-label={`Seleziona sfrido Ø ${intFmt(x.diameter)}, ${intFmt(
                                    x.qty
                                  )} pz da ${fmt(x.length / 100)} m`}
                                />
                              </td>
                              <td>{intFmt(x.diameter)}</td>
                              <td>{intFmt(x.qty)}</td>
                              <td>{fmt(x.length / 100)}</td>
                              <td>{fmt(w)}</td>
                            </tr>
                          );
                        })
                      )}
                      {filteredStockOptions.length > 0 && (
                        <tr className="total-row">
                          <td />
                          <td>Totale</td>
                          <td>{intFmt(totals.totalScrapPieces)}</td>
                          <td>{fmt(totals.totalScrapMeters)}</td>
                          <td>{fmt(totals.totalScrapWeight)}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="panel-footer-actions">
                  <button
                    className="btn primary small"
                    type="button"
                    onClick={handleTriggerUpdateStock}
                    disabled={stockOptions.length === 0}
                  >
                    Integra in Giacenza
                    {selectedStockKeys.size > 0 ? ` (${selectedStockKeys.size})` : ''}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <ConfirmModal
            isOpen={confirmStockModalOpen}
            title="Aggiorna Giacenza"
            message="Gli sfridi selezionati verranno integrati nella Giacenza attuale. Continuare?"
            confirmText="Integra Giacenza"
            cancelText="Annulla"
            showCloseButton={false}
            closeOnBackdrop={false}
            onConfirm={handleConfirmStockUpdate}
            onCancel={() => setConfirmStockModalOpen(false)}
          />

          <ConfirmModal
            isOpen={alertModalMessage !== null}
            title="Selezione richiesta"
            message={alertModalMessage || ''}
            confirmText="OK"
            showCancel={false}
            onConfirm={() => setAlertModalMessage(null)}
          />

          <ExportPlanModal
            isOpen={exportModalOpen}
            onClose={() => setExportModalOpen(false)}
            onExportExcel={() => {
              setExportModalOpen(false);
              onExportPlan();
            }}
            onDownloadPdf={() => {
              setExportModalOpen(false);
              downloadDiagramsPdf(
                operationalPlan.rows,
                result,
                onToast || (() => {}),
                projectName
              );
            }}
            onPrintPdf={() => {
              setExportModalOpen(false);
              exportDiagramsAsPdf(
                operationalPlan.rows,
                result,
                onToast || (() => {}),
                projectName
              );
            }}
            onExportPng={() => {
              setExportModalOpen(false);
              exportDiagramsAsPng(
                operationalPlan.rows,
                result,
                onToast || (() => {}),
                projectName
              );
            }}
          />
        </div>
      )}
    </section>
  );
};
