import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MasterRow } from '../types';
import { fmt, inputNumber, unitWeight } from '../utils/math';
import { ChevronDownIcon, OfficeFilterIcon } from './OfficeIcons';

interface DiameterFilterProps {
  rows: MasterRow[];
  selectedDiameters: number[];
  onSelectDiameters: (dias: number[]) => void;
  id?: string;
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
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [popoverPos, setPopoverPos] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selectedSet = useMemo(() => new Set(selectedDiameters), [selectedDiameters]);
  const sortedSelected = useMemo(
    () => [...selectedDiameters].sort((a, b) => a - b),
    [selectedDiameters]
  );

  const updatePopoverPosition = () => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const width = Math.min(324, vw - 24);
    const maxLeft = Math.max(12, vw - width - 12);
    const left = Math.max(12, Math.min(rect.left, maxLeft));
    // Apre sempre sotto la casella filtro sia in Giacenza che in Richiesta
    const top = Math.max(12, Math.min(rect.bottom + 8, Math.max(12, vh - 180)));
    const maxHeight = Math.max(170, vh - top - 14);
    setPopoverPos({ top, left, width, maxHeight });
  };

  const { summaries, totalValid, totalMeters, totalWeight } = useMemo(() => {
    const map = new Map<number, { count: number; meters: number; weight: number }>();
    let valid = 0;
    let metersSum = 0;
    let weightSum = 0;

    for (const r of rows) {
      const d = inputNumber(r.diameter);
      const q = inputNumber(r.qty);
      const l = inputNumber(r.length);
      if (d && q && l && q > 0 && l > 0) {
        const m = (q * l) / 100;
        const w = m * unitWeight(d);
        const prev = map.get(d) || { count: 0, meters: 0, weight: 0 };
        prev.count += 1;
        prev.meters += m;
        prev.weight += w;
        map.set(d, prev);
        valid += 1;
        metersSum += m;
        weightSum += w;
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

    return {
      summaries: list,
      totalValid: valid,
      totalMeters: metersSum,
      totalWeight: weightSum,
    };
  }, [rows, selectedDiameters]);

  useEffect(() => {
    if (!isOpen) return;
    updatePopoverPosition();

    const handlePointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const handleReposition = () => updatePopoverPosition();

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen]);

  const isFiltered = selectedDiameters.length > 0;
  const activeCount = useMemo(() => {
    if (!isFiltered) return totalValid;
    return summaries.reduce((sum, s) => (selectedSet.has(s.diameter) ? sum + s.count : sum), 0);
  }, [isFiltered, totalValid, summaries, selectedSet]);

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

  return (
    <div
      ref={wrapRef}
      className={`diameter-filter-smart ${isFiltered ? 'is-filtered' : ''} ${isOpen ? 'is-open' : ''}`.trim()}
    >
      <div className="diameter-filter-trigger-group">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          className="diameter-filter-trigger"
          onClick={() => {
            if (!isOpen) updatePopoverPosition();
            setIsOpen(prev => !prev);
          }}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-label="Filtra per diametro"
          title="Filtra tabella per uno o più diametri"
        >
          <OfficeFilterIcon size={16} />
          <span className="diameter-filter-trigger-text">
            {isFiltered ? `Filtri Ø` : 'Filtra Ø'}
          </span>
          <span className="diameter-filter-trigger-count">({activeCount})</span>
          <ChevronDownIcon size={15} className="diameter-filter-chevron" />
        </button>
      </div>

      {/* Etichette delle opzioni selezionate nella fascia dedicata */}
      <div className="diameter-selected-tags" aria-label="Diametri filtrati">
        {!isFiltered ? (
          <span className="diameter-selected-all-hint">Tutti i diametri</span>
        ) : (
          <>
            {sortedSelected.map(dia => (
              <span key={dia} className="diameter-selected-tag">
                <span>Ø {dia} mm</span>
                <button
                  type="button"
                  className="diameter-tag-remove"
                  onClick={() => handleToggleDiameter(dia)}
                  aria-label={`Rimuovi filtro Ø ${dia} mm`}
                  title={`Rimuovi Ø ${dia} mm`}
                >
                  ×
                </button>
              </span>
            ))}
            <button
              type="button"
              className="diameter-tags-clear-link"
              onClick={handleSelectAll}
              title="Mostra tutti i diametri"
            >
              Tutti
            </button>
          </>
        )}
      </div>

      {isOpen && popoverPos && (
        <div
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
            <div className="diameter-popover-all-info">
              <span className="diameter-popover-all-label">Tutti i diametri</span>
              <span className="diameter-popover-all-meta">
                {totalValid} {totalValid === 1 ? 'voce' : 'voci'} · {fmt(totalMeters)} m ·{' '}
                {fmt(totalWeight)} kg
              </span>
            </div>
          </label>

          {summaries.length > 0 ? (
            <div className="diameter-popover-grid">
              {summaries.map(item => {
                const isActive = selectedSet.has(item.diameter);
                return (
                  <label
                    key={item.diameter}
                    className={`diameter-popover-option ${isActive ? 'active' : ''}`}
                  >
                    <div className="diameter-option-top">
                      <span className="diameter-option-check-label">
                        <input
                          type="checkbox"
                          className="table-checkbox diameter-option-checkbox"
                          checked={isActive}
                          onChange={() => handleToggleDiameter(item.diameter)}
                        />
                        <span className="diameter-option-dia">Ø {item.diameter}</span>
                      </span>
                      <span className="diameter-option-count">
                        {item.count} {item.count === 1 ? 'voce' : 'voci'}
                      </span>
                    </div>
                    <span className="diameter-option-meta">
                      <span className="diameter-option-meta-line">{fmt(item.meters)} m</span>
                      <span className="diameter-option-meta-line">{fmt(item.weight)} kg</span>
                    </span>
                  </label>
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
        </div>
      )}
    </div>
  );
};
