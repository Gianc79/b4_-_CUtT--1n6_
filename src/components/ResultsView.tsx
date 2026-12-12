import React, { useState, useMemo, useRef, useEffect } from 'react';
import { OperationalRow, OptimizationResult } from '../types';
import { fmt, intFmt, resultKey, unitWeight } from '../utils/math';
import { buildOperationalPlan } from '../utils/optimizer';
import { SCRAP_PRESELECT_THRESHOLDS } from '../utils/constants';
import { CutDiagramBar } from './CutDiagramBar';
import { ConfirmModal } from './ConfirmModal';
import { ExportPlanModal } from './ExportPlanModal';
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
  SearchIcon,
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
  activeFilterDiameters?: number[];
  onClearActiveFilter?: () => void;
  completedOperationKeys?: string[];
  onToggleOperationComplete?: (opKey: string) => void;
  onResetCompletedOperations?: () => void;
  onOptimize: () => void;
  onUndoOptimize?: () => void;
  canUndoOptimize?: boolean;
  onExportPlan: () => void;
  onUpdateDemand?: () => void;
  onUpdateStock: (selected: SelectedStockItem[]) => void;
  onToast?: (msg: string) => void;
}

export function getOperationKey(op: OperationalRow, idx: number): string {
  return `${op.barId}_${op.diameter}_${op.barUnits}_${op.cutLength}_${op.cutCount}_${op.isRecovery ? 'r' : 'o'}_${idx}`;
}

interface KpiDonutRingProps {
  percent: number;
  label: string;
  progressColor: string;
  trackColor: string;
  textColor?: string;
  ariaLabel: string;
}

const KpiDonutRing: React.FC<KpiDonutRingProps> = ({
  percent,
  label,
  progressColor,
  trackColor,
  textColor,
  ariaLabel,
}) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const visualPct =
    clamped >= 99.95 ? 100 : clamped > 0 ? Math.min(clamped, 97.5) : 0;
  const size = 50;
  const strokeWidth = 5.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - visualPct / 100);

  return (
    <div className="kpi-ring-wrap" role="img" aria-label={ariaLabel}>
      <svg
        className="kpi-ring-svg"
        viewBox={`0 0 ${size} ${size}`}
        width={size}
        height={size}
        aria-hidden="true"
      >
        {trackColor !== 'transparent' && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth={strokeWidth}
          />
        )}
        {visualPct > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={progressColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="butt"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </svg>
      <span
        className="kpi-ring-text"
        style={textColor ? { color: textColor } : undefined}
      >
        {label}
      </span>
    </div>
  );
};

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
  onExportPlan,
  onUpdateStock,
  onToast,
}) => {
  const [displayMode, setDisplayMode] = useState<'table' | 'visual'>('table');
  const [resultDiaFilter, setResultDiaFilter] = useState<number | 'all'>('all');
  const [idSearch, setIdSearch] = useState('');
  const [openHeaderFilter, setOpenHeaderFilter] = useState<'id' | 'dia' | null>(null);
  const [headerFilterPos, setHeaderFilterPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const idSearchInputRef = useRef<HTMLInputElement>(null);
  const idFilterBtnRef = useRef<HTMLButtonElement>(null);
  const diaFilterBtnRef = useRef<HTMLButtonElement>(null);
  const headerFilterPopoverRef = useRef<HTMLDivElement>(null);
  const planPanelHeadRef = useRef<HTMLDivElement>(null);
  const [planHeadHeight, setPlanHeadHeight] = useState(46);
  const [selectedStockKeys, setSelectedStockKeys] = useState<Set<string>>(new Set());
  const [confirmStockModalOpen, setConfirmStockModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [alertModalMessage, setAlertModalMessage] = useState<string | null>(null);

  const has = !!(result && Array.isArray(result.patterns));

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

  // Chiude eventuali popover filtro intestazione al cambio vista
  useEffect(() => {
    setOpenHeaderFilter(null);
  }, [displayMode]);

  const computeHeaderFilterPosition = (kind: 'id' | 'dia') => {
    const btn = kind === 'id' ? idFilterBtnRef.current : diaFilterBtnRef.current;
    if (!btn) return null;
    const rect = btn.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const margin = 10;
    const width = Math.min(kind === 'id' ? 236 : 210, vw - margin * 2);
    const left = Math.max(margin, Math.min(rect.left, vw - width - margin));
    const maxTop = Math.max(margin, vh - 270);
    const top = Math.min(rect.bottom + 6, maxTop);
    return { top, left, width };
  };

  const toggleHeaderFilter = (kind: 'id' | 'dia') => {
    if (openHeaderFilter === kind) {
      setOpenHeaderFilter(null);
      return;
    }
    const pos = computeHeaderFilterPosition(kind);
    if (pos) {
      setHeaderFilterPos(pos);
      setOpenHeaderFilter(kind);
    }
  };

  useEffect(() => {
    if (!openHeaderFilter) return;

    const updatePos = () => {
      const pos = computeHeaderFilterPosition(openHeaderFilter);
      if (pos) setHeaderFilterPos(pos);
    };

    if (openHeaderFilter === 'id') {
      window.requestAnimationFrame(() => {
        idSearchInputRef.current?.focus();
      });
    }

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        headerFilterPopoverRef.current?.contains(target) ||
        idFilterBtnRef.current?.contains(target) ||
        diaFilterBtnRef.current?.contains(target)
      ) {
        return;
      }
      setOpenHeaderFilter(null);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenHeaderFilter(null);
      }
    };

    const handleScroll = (e: Event) => {
      const target = e.target as Node | null;
      if (target && headerFilterPopoverRef.current?.contains(target)) {
        return;
      }
      setOpenHeaderFilter(null);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', handleScroll, true);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [openHeaderFilter]);

  // Memoizza il piano operativo ed evita ricalcoli superflui a ogni click su checkbox o tab
  const operationalPlan = useMemo(() => {
    if (!has || !result) return { cuts: [], rows: [] };
    return buildOperationalPlan(result);
  }, [has, result]);

  const completedSet = useMemo(
    () => new Set(completedOperationKeys),
    [completedOperationKeys]
  );

  const resultDiameters = useMemo(() => {
    if (!has || !result) return [];
    const set = new Set<number>(operationalPlan.rows.map(r => r.diameter));
    return Array.from(set).sort((a, b) => a - b);
  }, [has, result, operationalPlan.rows]);

  const resultDiameterCounts = useMemo(() => {
    const map = new Map<number, number>();
    for (const r of operationalPlan.rows) {
      map.set(r.diameter, (map.get(r.diameter) || 0) + 1);
    }
    return map;
  }, [operationalPlan.rows]);

  const availableBarIds = useMemo(() => {
    const set = new Set<number>();
    for (const r of operationalPlan.rows) {
      if (resultDiaFilter !== 'all' && r.diameter !== resultDiaFilter) continue;
      set.add(r.barId);
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [operationalPlan.rows, resultDiaFilter]);

  const maxBarId = useMemo(() => {
    if (operationalPlan.rows.length === 0) return 0;
    return operationalPlan.rows.reduce((max, r) => (r.barId > max ? r.barId : max), 0);
  }, [operationalPlan.rows]);

  useEffect(() => {
    if (!idSearch) return;
    const parsed = Number(idSearch);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > maxBarId) {
      setIdSearch('');
    }
  }, [maxBarId, idSearch]);

  const handleIdSearchChange = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed === '') {
      setIdSearch('');
      return;
    }
    if (!/^\d+$/.test(trimmed)) {
      onToast?.(
        maxBarId > 0
          ? `Inserisci solo numeri interi da 1 a ${maxBarId}`
          : 'Inserisci solo numeri interi'
      );
      return;
    }
    const num = parseInt(trimmed, 10);
    if (!Number.isInteger(num) || num < 1 || (maxBarId > 0 && num > maxBarId)) {
      onToast?.(`Inserisci un ID intero compreso tra 1 e ${maxBarId}`);
      return;
    }
    setIdSearch(String(num));
  };

  // Filtro attivo sui risultati (diametro + ID barra)
  const filteredOperationsWithIndex = useMemo(() => {
    const queryNum = idSearch.trim() ? Number(idSearch.trim()) : null;
    return operationalPlan.rows
      .map((op, idx) => ({ op, idx, key: getOperationKey(op, idx) }))
      .filter(({ op }) => {
        if (resultDiaFilter !== 'all' && op.diameter !== resultDiaFilter) return false;
        if (queryNum !== null && op.barId !== queryNum) return false;
        return true;
      });
  }, [operationalPlan.rows, resultDiaFilter, idSearch]);

  const filteredCuts = useMemo(() => {
    if (resultDiaFilter === 'all') return operationalPlan.cuts;
    return operationalPlan.cuts.filter(c => c.diameter === resultDiaFilter);
  }, [operationalPlan.cuts, resultDiaFilter]);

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

  const totals = useMemo(() => {
    if (!has || !result) {
      return {
        usedWeight: 0,
        diaList: '',
        totalUsedBarsPieces: 0,
        totalUsedBarsMeters: 0,
        totalUnmetPieces: 0,
        totalUnmetMeters: 0,
        totalUnmetWeight: 0,
        totalScrapPieces: 0,
        totalScrapMeters: 0,
        totalScrapWeight: 0,
      };
    }

    const usedWeight = (result.usedByLength || []).reduce(
      (sum, x) => sum + (Number(x.weight) || 0),
      0
    );
    const diaList = (
      result.diameters ||
      Array.from(new Set((result.initialDemand || []).map(x => x.diameter)))
    ).join(', ');

    const totalUsedBarsPieces = result.usedByLength.reduce((sum, x) => sum + x.qty, 0);
    const totalUsedBarsMeters = result.usedByLength.reduce(
      (sum, x) => sum + x.qty * (x.length / 100),
      0
    );

    const totalUnmetPieces = result.unmet.reduce((sum, x) => sum + x.remaining, 0);
    const totalUnmetMeters = result.unmet.reduce(
      (sum, x) => sum + x.remaining * (x.length / 100),
      0
    );
    const totalUnmetWeight = result.unmet.reduce(
      (sum, x) => sum + x.remaining * (x.length / 100) * unitWeight(x.diameter),
      0
    );

    const totalScrapPieces = stockOptions.reduce((sum, x) => sum + x.qty, 0);
    const totalScrapMeters = stockOptions.reduce(
      (sum, x) => sum + x.qty * (x.length / 100),
      0
    );
    const totalScrapWeight = stockOptions.reduce(
      (sum, x) => sum + x.qty * (x.length / 100) * unitWeight(x.diameter),
      0
    );

    return {
      usedWeight,
      diaList,
      totalUsedBarsPieces,
      totalUsedBarsMeters,
      totalUnmetPieces,
      totalUnmetMeters,
      totalUnmetWeight,
      totalScrapPieces,
      totalScrapMeters,
      totalScrapWeight,
    };
  }, [has, result, stockOptions]);

  const getItemKey = (idx: number) => `scrap_${idx}`;

  const handleToggleStockItem = (idx: number) => {
    const key = getItemKey(idx);
    setSelectedStockKeys(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleToggleAllStock = (allKeys: string[], allChecked: boolean) => {
    if (allChecked) {
      setSelectedStockKeys(new Set());
    } else {
      setSelectedStockKeys(new Set(allKeys));
    }
  };

  // Pre-selezione intelligente degli sfridi recuperabili sopra soglia (cm)
  const handleSelectScrapsAbove = (minCm: number) => {
    const matchingKeys = new Set<string>();
    stockOptions.forEach((item, idx) => {
      if (item.length >= minCm) {
        matchingKeys.add(getItemKey(idx));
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
    const selected = stockOptions.filter((_, idx) =>
      selectedStockKeys.has(getItemKey(idx))
    );
    if (selected.length === 0) {
      setAlertModalMessage('Seleziona almeno uno sfrido dalla tabella.');
      return;
    }
    setConfirmStockModalOpen(true);
  };

  const handleConfirmStockUpdate = () => {
    const selected = stockOptions.filter((_, idx) =>
      selectedStockKeys.has(getItemKey(idx))
    );
    onUpdateStock(selected);
    setSelectedStockKeys(new Set());
    setConfirmStockModalOpen(false);
  };

  const allStockKeys = stockOptions.map((_, idx) => getItemKey(idx));
  const stockAllChecked =
    allStockKeys.length > 0 && allStockKeys.every(k => selectedStockKeys.has(k));
  const stockSomeChecked =
    allStockKeys.some(k => selectedStockKeys.has(k)) && !stockAllChecked;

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
      <div className="section-head">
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
          <button
            className="btn primary"
            type="button"
            id="optimizeBtn"
            onClick={onOptimize}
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
            className="btn ghost icon-only"
            onClick={onUndoOptimize}
            disabled={!canUndoOptimize}
            title={
              canUndoOptimize
                ? 'Annulla ultima ottimizzazione'
                : 'Nessuna ottimizzazione da annullare'
            }
            aria-label="Annulla ultima ottimizzazione"
          >
            <OfficeUndoIcon size={18} />
          </button>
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
                    )} pezzi per esaurimento Giacenza.`}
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

            <div className="kpi-card kpi-card-with-ring">
              <div className="kpi-card-left">
                <div className="kpi-label">Pezzi evasi</div>
                <div className="kpi-value kpi-value-good">{intFmt(result.fulfilledPieces)}</div>
                <div className="kpi-meta">su {intFmt(result.requestedPieces)} pz</div>
              </div>
              <KpiDonutRing
                percent={fulfillmentPct}
                label={fulfillmentRingLabel}
                progressColor="var(--bar-cut)"
                trackColor="transparent"
                textColor="var(--accent-ink)"
                ariaLabel={`Evasione ${fulfillmentRingLabel}`}
              />
            </div>

            <div className="kpi-card kpi-card-with-ring">
              <div className="kpi-card-left">
                <div className="kpi-label">Resa totale</div>
                <div className="kpi-value kpi-value-good">
                  {fmt(result.usedMeters)} <span className="kpi-unit">m</span>
                </div>
                <div className="kpi-meta kpi-scrap-meta">
                  Sfrido {fmt(result.scrapMeters)} m
                </div>
              </div>
              <KpiDonutRing
                percent={yieldPct}
                label={yieldRingLabel}
                progressColor="var(--bar-cut)"
                trackColor="transparent"
                ariaLabel={`Resa ${yieldRingLabel}, sfrido ${fmt(result.scrapPct, 1)}%`}
              />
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
                  <OfficeExportPrintIcon size={14} />
                  <span>Esporta</span>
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
                  {(resultDiaFilter !== 'all' || idSearch.trim() !== '') && (
                    <div className="active-filter-notice" role="status">
                      <span>
                        Filtro attivo:
                        {idSearch.trim() ? ` ID ${idSearch.trim()}` : ''}
                        {idSearch.trim() && resultDiaFilter !== 'all' ? ' ·' : ''}
                        {resultDiaFilter !== 'all' ? ` Ø ${resultDiaFilter} mm` : ''}
                      </span>
                      <button
                        type="button"
                        className="link-action-btn"
                        onClick={() => {
                          setIdSearch('');
                          setResultDiaFilter('all');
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
                            <button
                              ref={idFilterBtnRef}
                              type="button"
                              className={`th-filter-btn ${
                                idSearch.trim() ? 'is-filtered' : ''
                              } ${openHeaderFilter === 'id' ? 'is-open' : ''}`}
                              onClick={() => toggleHeaderFilter('id')}
                              aria-expanded={openHeaderFilter === 'id'}
                              aria-haspopup="dialog"
                              title={
                                idSearch.trim()
                                  ? `Filtro ID attivo: ${idSearch.trim()}`
                                  : 'Filtra per ID'
                              }
                            >
                              <span className="th-filter-labels">
                                <span className="th-line1">ID</span>
                                <span className="th-line2">n</span>
                              </span>
                              <span className="th-filter-arrow" aria-hidden="true">
                                ▾
                              </span>
                            </button>
                          ) : (
                            <>
                              <span className="th-line1">ID</span>
                              <span className="th-line2">n</span>
                            </>
                          )}
                        </th>
                        <th className="th-filterable">
                          {operationalPlan.rows.length > 0 ? (
                            <button
                              ref={diaFilterBtnRef}
                              type="button"
                              className={`th-filter-btn ${
                                resultDiaFilter !== 'all' ? 'is-filtered' : ''
                              } ${openHeaderFilter === 'dia' ? 'is-open' : ''}`}
                              onClick={() => toggleHeaderFilter('dia')}
                              aria-expanded={openHeaderFilter === 'dia'}
                              aria-haspopup="dialog"
                              title={
                                resultDiaFilter !== 'all'
                                  ? `Filtro diametro attivo: Ø ${resultDiaFilter} mm`
                                  : 'Filtra per Diametro'
                              }
                            >
                              <span className="th-filter-labels">
                                <span className="th-line1">Ø</span>
                                <span className="th-line2">mm</span>
                              </span>
                              <span className="th-filter-arrow" aria-hidden="true">
                                ▾
                              </span>
                            </button>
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
                            (allocatedCm / 100) * unitWeight(op.diameter) * op.barCount;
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
                      {resultDiaFilter === 'all' &&
                        !idSearch.trim() &&
                        operationalPlan.rows.length > 0 && (
                          <tr className="total-row">
                            <td />
                            <td>Totale</td>
                            <td>{intFmt(result.usedBars)}</td>
                            <td>{fmt(result.usedMeters)}</td>
                            <td>—</td>
                            <td>{fmt(result.scrapMeters)}</td>
                            {filteredCuts.map((d, cidx) => (
                              <td key={cidx}>{intFmt(d.fulfilled)}</td>
                            ))}
                            <td>{fmt(totals.usedWeight)}</td>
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
                        <th>
                          <span className="th-line1">Ø</span>
                          <span className="th-line2">mm</span>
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
                      {result.usedByLength.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="empty-state-cell">
                            Nessuna barra utilizzata.
                          </td>
                        </tr>
                      ) : (
                        [...result.usedByLength]
                          .sort(
                            (a, b) =>
                              Number(b.diameter) - Number(a.diameter) ||
                              Number(b.length) - Number(a.length)
                          )
                          .map((x, idx) => (
                            <tr key={idx}>
                              <td>{intFmt(x.diameter)}</td>
                              <td>{intFmt(x.qty)}</td>
                              <td>{fmt(x.length / 100)}</td>
                              <td>{fmt(x.weight)}</td>
                            </tr>
                          ))
                      )}
                      <tr className="total-row">
                        <td>Totale</td>
                        <td>{intFmt(totals.totalUsedBarsPieces)}</td>
                        <td>{fmt(totals.totalUsedBarsMeters)}</td>
                        <td>{fmt(totals.usedWeight)}</td>
                      </tr>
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
                        <th>
                          <span className="th-line1">Ø</span>
                          <span className="th-line2">mm</span>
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
                      {result.unmet.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="empty-state-cell">
                            Richiesta completamente evasa.
                          </td>
                        </tr>
                      ) : (
                        result.unmet.map((x, i) => (
                          <tr key={i}>
                            <td>{intFmt(x.diameter)}</td>
                            <td>{intFmt(x.remaining)}</td>
                            <td>{fmt(x.length / 100)}</td>
                            <td>
                              {fmt(
                                x.remaining * (x.length / 100) * unitWeight(x.diameter)
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                      {result.unmet.length > 0 && (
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
                              handleToggleAllStock(allStockKeys, stockAllChecked)
                            }
                            disabled={stockOptions.length === 0}
                            aria-label="Seleziona tutti gli sfridi"
                          />
                        </th>
                        <th>
                          <span className="th-line1">Ø</span>
                          <span className="th-line2">mm</span>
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
                      {stockOptions.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="empty-state-cell">
                            Nessuno sfrido generato dal piano di taglio.
                          </td>
                        </tr>
                      ) : (
                        stockOptions.map((x, i) => {
                          const isChecked = selectedStockKeys.has(getItemKey(i));
                          const w = x.qty * (x.length / 100) * unitWeight(x.diameter);
                          return (
                            <tr key={i} className={isChecked ? 'row-selected' : ''}>
                              <td>
                                <input
                                  className="table-checkbox"
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => handleToggleStockItem(i)}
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
                      {stockOptions.length > 0 && (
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

          {/* Popover filtri intestazione tabella Piano Operativo (ID e Diametro) */}
          {openHeaderFilter && headerFilterPos && (
            <div
              ref={headerFilterPopoverRef}
              className="th-filter-popover"
              role="dialog"
              aria-label={
                openHeaderFilter === 'id' ? 'Filtra per ID barra' : 'Filtra per Diametro'
              }
              style={{
                top: `${headerFilterPos.top}px`,
                left: `${headerFilterPos.left}px`,
                width: `${headerFilterPos.width}px`,
              }}
            >
              {openHeaderFilter === 'id' ? (
                <>
                  <div className="th-filter-popover-head">
                    <span className="th-filter-popover-title">Filtra per ID</span>
                    {idSearch.trim() !== '' && (
                      <button
                        type="button"
                        className="link-action-btn"
                        onClick={() => {
                          setIdSearch('');
                          setOpenHeaderFilter(null);
                        }}
                      >
                        Tutti
                      </button>
                    )}
                  </div>
                  <form
                    className="th-filter-id-form"
                    onSubmit={e => {
                      e.preventDefault();
                      setOpenHeaderFilter(null);
                    }}
                  >
                    <div className="id-search-wrap">
                      <SearchIcon size={14} className="id-search-icon" />
                      <input
                        ref={idSearchInputRef}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        enterKeyHint="done"
                        autoComplete="off"
                        className="id-search-input"
                        value={idSearch}
                        onChange={e => handleIdSearchChange(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            setOpenHeaderFilter(null);
                          }
                        }}
                        placeholder={maxBarId > 0 ? `Cerca ID (1-${maxBarId})` : 'Cerca ID'}
                        aria-label={
                          maxBarId > 0
                            ? `Cerca per ID barra da 1 a ${maxBarId}`
                            : 'Cerca per ID barra'
                        }
                      />
                      {idSearch.length > 0 && (
                        <button
                          type="button"
                          className="id-search-clear-btn"
                          onClick={() => setIdSearch('')}
                          title="Rimuovi filtro ID"
                          aria-label="Rimuovi filtro ID"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  </form>
                  {availableBarIds.length > 0 && (
                    <div className="th-filter-id-grid" role="listbox" aria-label="Elenco ID">
                      <button
                        type="button"
                        className={`th-filter-id-chip ${idSearch.trim() === '' ? 'is-selected' : ''}`}
                        onClick={() => {
                          setIdSearch('');
                          setOpenHeaderFilter(null);
                        }}
                      >
                        Tutti
                      </button>
                      {availableBarIds.map(id => {
                        const active = idSearch.trim() === String(id);
                        return (
                          <button
                            key={id}
                            type="button"
                            className={`th-filter-id-chip ${active ? 'is-selected' : ''}`}
                            onClick={() => {
                              setIdSearch(String(id));
                              setOpenHeaderFilter(null);
                            }}
                          >
                            {id}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="th-filter-popover-head">
                    <span className="th-filter-popover-title">Filtra per Diametro</span>
                  </div>
                  <div className="th-filter-option-list" role="listbox" aria-label="Elenco diametri">
                    <button
                      type="button"
                      className={`th-filter-option ${resultDiaFilter === 'all' ? 'is-selected' : ''}`}
                      onClick={() => {
                        setResultDiaFilter('all');
                        setOpenHeaderFilter(null);
                      }}
                    >
                      <span>Tutti Ø</span>
                      <span className="th-filter-option-count">{operationalPlan.rows.length}</span>
                    </button>
                    {resultDiameters.map(dia => {
                      const active = resultDiaFilter === dia;
                      return (
                        <button
                          key={dia}
                          type="button"
                          className={`th-filter-option ${active ? 'is-selected' : ''}`}
                          onClick={() => {
                            setResultDiaFilter(dia);
                            setOpenHeaderFilter(null);
                          }}
                        >
                          <span>Ø {dia} mm</span>
                          <span className="th-filter-option-count">
                            {resultDiameterCounts.get(dia) || 0}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
