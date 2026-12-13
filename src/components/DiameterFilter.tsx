import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MasterRow } from '../types';
import { fmt, inputNumber, unitWeight } from '../utils/math';

interface DiameterFilterProps {
  rows: MasterRow[];
  selectedDiameters: number[];
  onSelectDiameters: (dias: number[]) => void;
  id?: string;
  steelSpecificWeight?: number;
}

interface DiameterSummary {
  diameter: number;
  count: number;
  meters: number;
  weight: number;
}

export const DiameterFilter: React.FC<DiameterFilterProps> = ({
  rows,
  selectedDiameters,
  onSelectDiameters,
  id = 'diameter-filter-select',
  steelSpecificWeight,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [popoverPos, setPopoverPos] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const selectedSet = useMemo(() => new Set(selectedDiameters), [selectedDiameters]);
  const sortedSelected = useMemo(
    () => [...selectedDiameters].sort((a, b) => a - b),
    [selectedDiameters]
  );

  const updatePopoverPosition = () => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const vv = window.visualViewport;
    const vw = vv?.width || window.innerWidth || document.documentElement.clientWidth;
    const vh = vv?.height || window.innerHeight || document.documentElement.clientHeight;
    const width = Math.min(324, vw - 24);
    const maxLeft = Math.max(12, vw - width - 12);
    const left = Math.max(12, Math.min(rect.left, maxLeft));
    // Apre sempre sotto l'intestazione del campo Diametro sia in Giacenza che in Richiesta
    const top = Math.max(12, Math.min(rect.bottom + 6, Math.max(12, vh - 180)));
    const maxHeight = Math.max(170, vh - top - 14);
    setPopoverPos({ top, left, width, maxHeight });
  };

  const summaries = useMemo(() => {
    const map = new Map<number, { count: number; meters: number; weight: number }>();

    for (const r of rows) {
      const d = inputNumber(r.diameter);
      const q = inputNumber(r.qty);
      const l = inputNumber(r.length);
      if (d && q && l && q > 0 && l > 0) {
        const m = (q * l) / 100;
        const w = m * unitWeight(d, steelSpecificWeight);
        const prev = map.get(d) || { count: 0, meters: 0, weight: 0 };
        prev.count += 1;
        prev.meters += m;
        prev.weight += w;
        map.set(d, prev);
      }
    }

    for (const d of selectedDiameters) {
      if (!map.has(d)) {
        map.set(d, { count: 0, meters: 0, weight: 0 });
      }
    }

    const list: DiameterSummary[] = Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([diameter, stats]) => ({
        diameter,
        count: stats.count,
        meters: stats.meters,
        weight: stats.weight,
      }));

    return list;
  }, [rows, selectedDiameters, steelSpecificWeight]);

  useEffect(() => {
    if (!isOpen) return;
    updatePopoverPosition();

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const handleScroll = (e: Event) => {
      const target = e.target as Node | null;
      if (target && popoverRef.current?.contains(target)) {
        return;
      }
      const btn = triggerRef.current;
      if (!btn) {
        setIsOpen(false);
        return;
      }
      const rect = btn.getBoundingClientRect();
      const vh =
        window.visualViewport?.height ||
        window.innerHeight ||
        document.documentElement.clientHeight;
      if (rect.bottom < 0 || rect.top > vh) {
        setIsOpen(false);
        return;
      }
      updatePopoverPosition();
    };
    const handleReposition = () => updatePopoverPosition();

    const vv = window.visualViewport;
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleScroll, true);
    vv?.addEventListener('resize', handleReposition);
    vv?.addEventListener('scroll', handleReposition);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleScroll, true);
      vv?.removeEventListener('resize', handleReposition);
      vv?.removeEventListener('scroll', handleReposition);
    };
  }, [isOpen]);

  const isFiltered = selectedDiameters.length > 0;

  const handleToggleDiameter = (dia: number) => {
    const next = new Set(selectedDiameters);
    if (next.has(dia)) {
      next.delete(dia);
    } else {
      next.add(dia);
    }
    onSelectDiameters(Array.from(next).sort((a, b) => a - b));
  };

  const handleSelectAll = () => {
    onSelectDiameters([]);
  };

  const activeFilterSummary =
    sortedSelected.length === 1
      ? `${sortedSelected[0]} mm`
      : `${sortedSelected.length} Ø`;

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={`th-filter-btn ${isFiltered ? 'is-filtered' : ''} ${isOpen ? 'is-open' : ''}`.trim()}
        onClick={() => {
          if (!isOpen) updatePopoverPosition();
          setIsOpen(prev => !prev);
        }}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={
          isFiltered
            ? `Filtro diametro attivo: ${sortedSelected.map(d => `Ø ${d}`).join(', ')} mm`
            : 'Filtra per diametro'
        }
        title={
          isFiltered
            ? `Filtro diametro attivo: ${sortedSelected.map(d => `Ø ${d}`).join(', ')} mm`
            : 'Filtra tabella per uno o più diametri'
        }
      >
        <span className="th-filter-labels">
          <span className="th-line1">Ø</span>
          <span className="th-line2">{isFiltered ? activeFilterSummary : 'mm'}</span>
        </span>
        <span className="th-filter-arrow" aria-hidden="true">
          <svg viewBox="0 0 12 12" width="12" height="12" fill="none">
            <path
              d="M2.2 4.1h7.6L6 8.5 2.2 4.1z"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>

      {isOpen &&
        popoverPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            className="diameter-popover"
            role="dialog"
            aria-label="Seleziona uno o più diametri da filtrare"
            style={{
              top: `${popoverPos.top}px`,
              left: `${popoverPos.left}px`,
              width: `${popoverPos.width}px`,
              maxHeight: `${popoverPos.maxHeight}px`,
            }}
          >
            <div className="diameter-popover-head">
              <div className="diameter-popover-title">Filtra per diametro</div>
              <div className="diameter-popover-sub">
                {summaries.length}{' '}
                {summaries.length === 1 ? 'diametro presente' : 'diametri presenti'}
              </div>
            </div>

            <label className={`diameter-popover-all ${!isFiltered ? 'active' : ''}`}>
              <input
                type="checkbox"
                className="table-checkbox diameter-option-checkbox"
                checked={!isFiltered}
                onChange={handleSelectAll}
              />
              <span className="diameter-popover-all-label">Seleziona tutti</span>
            </label>

            {summaries.length > 0 ? (
              <div className="diameter-popover-grid">
                {summaries.map(item => {
                  const isActive = selectedSet.has(item.diameter);
                  return (
                    <button
                      key={item.diameter}
                      type="button"
                      className={`diameter-popover-option ${isActive ? 'active' : ''}`}
                      aria-pressed={isActive}
                      onClick={() => handleToggleDiameter(item.diameter)}
                    >
                      <span className="diameter-option-dia">Ø {item.diameter}</span>
                      <span className="diameter-option-right">
                        <span className="diameter-option-count">
                          {item.count} {item.count === 1 ? 'voce' : 'voci'}
                        </span>
                        <span className="diameter-option-meta">
                          <span className="diameter-option-meta-line">{fmt(item.meters)} m</span>
                          <span className="diameter-option-meta-line">{fmt(item.weight)} kg</span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="diameter-popover-empty">
                Nessun diametro valido presente in tabella.
              </div>
            )}

            <div className="diameter-popover-foot">
              <button
                type="button"
                className="btn xs ghost diameter-popover-foot-btn"
                onClick={handleSelectAll}
                disabled={!isFiltered}
              >
                Azzera
              </button>
              <button
                type="button"
                className="btn xs primary diameter-popover-foot-btn"
                onClick={() => setIsOpen(false)}
              >
                Applica
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
