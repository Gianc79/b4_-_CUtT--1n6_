import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MasterRow } from '../types';
import { fmt, inputNumber } from '../utils/math';
import { CheckIcon, ChevronDownIcon, OfficeFilterIcon } from './OfficeIcons';

interface DiameterFilterProps {
  rows: MasterRow[];
  selectedDiameter: number | 'all';
  onSelectDiameter: (dia: number | 'all') => void;
  id?: string;
}

interface DiameterSummary {
  diameter: number;
  count: number;
  meters: number;
}

export const DiameterFilter: React.FC<DiameterFilterProps> = ({
  rows,
  selectedDiameter,
  onSelectDiameter,
  id = 'diameter-filter-select',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const updatePopoverPosition = () => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth;
    const width = Math.min(312, vw - 24);
    const maxLeft = Math.max(12, vw - width - 12);
    const left = Math.max(12, Math.min(rect.left, maxLeft));
    const top = rect.bottom + 8;
    setPopoverPos({ top, left, width });
  };

  const { summaries, totalValid, totalMeters } = useMemo(() => {
    const map = new Map<number, { count: number; meters: number }>();
    let valid = 0;
    let metersSum = 0;

    for (const r of rows) {
      const d = inputNumber(r.diameter);
      const q = inputNumber(r.qty);
      const l = inputNumber(r.length);
      if (d && q && l && q > 0 && l > 0) {
        const m = (q * l) / 100;
        const prev = map.get(d) || { count: 0, meters: 0 };
        prev.count += 1;
        prev.meters += m;
        map.set(d, prev);
        valid += 1;
        metersSum += m;
      }
    }

    if (selectedDiameter !== 'all' && !map.has(selectedDiameter)) {
      map.set(selectedDiameter, { count: 0, meters: 0 });
    }

    const list: DiameterSummary[] = Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([diameter, stats]) => ({
        diameter,
        count: stats.count,
        meters: stats.meters,
      }));

    return { summaries: list, totalValid: valid, totalMeters: metersSum };
  }, [rows, selectedDiameter]);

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

  const isFiltered = selectedDiameter !== 'all';
  const activeCount =
    selectedDiameter === 'all'
      ? totalValid
      : summaries.find(s => s.diameter === selectedDiameter)?.count ?? 0;

  const handleSelect = (val: number | 'all') => {
    onSelectDiameter(val);
    setIsOpen(false);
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
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-label="Filtra per diametro"
          title="Filtra tabella per diametro"
        >
          <OfficeFilterIcon size={16} />
          <span className="diameter-filter-trigger-text">
            {isFiltered ? `Ø ${selectedDiameter} mm` : 'Tutti i Ø'}
          </span>
          <span className="diameter-filter-trigger-count">({activeCount})</span>
          <ChevronDownIcon size={15} className="diameter-filter-chevron" />
        </button>

        {isFiltered && (
          <button
            type="button"
            className="diameter-filter-clear-btn"
            onClick={() => handleSelect('all')}
            title="Mostra tutti i diametri"
            aria-label="Rimuovi filtro diametro"
          >
            ×
          </button>
        )}
      </div>

      {isOpen && popoverPos && (
        <div
          className="diameter-popover"
          role="listbox"
          aria-label="Seleziona diametro da filtrare"
          style={{
            top: `${popoverPos.top}px`,
            left: `${popoverPos.left}px`,
            width: `${popoverPos.width}px`,
          }}
        >
          <div className="diameter-popover-head">
            <div className="diameter-popover-title">Filtra per diametro</div>
            <div className="diameter-popover-sub">
              {summaries.length}{' '}
              {summaries.length === 1 ? 'diametro presente' : 'diametri presenti'}
            </div>
          </div>

          <button
            type="button"
            role="option"
            aria-selected={selectedDiameter === 'all'}
            className={`diameter-popover-all ${selectedDiameter === 'all' ? 'active' : ''}`}
            onClick={() => handleSelect('all')}
          >
            <div className="diameter-popover-all-info">
              <span className="diameter-popover-all-label">Tutti i diametri</span>
              <span className="diameter-popover-all-meta">
                {totalValid} {totalValid === 1 ? 'voce' : 'voci'} · {fmt(totalMeters)} m
              </span>
            </div>
            {selectedDiameter === 'all' && (
              <span className="diameter-popover-check" aria-hidden="true">
                <CheckIcon size={15} />
              </span>
            )}
          </button>

          {summaries.length > 0 ? (
            <div className="diameter-popover-grid">
              {summaries.map(item => {
                const isActive = selectedDiameter === item.diameter;
                return (
                  <button
                    key={item.diameter}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    className={`diameter-popover-option ${isActive ? 'active' : ''}`}
                    onClick={() => handleSelect(item.diameter)}
                  >
                    <div className="diameter-option-top">
                      <span className="diameter-option-dia">Ø {item.diameter}</span>
                      {isActive && (
                        <span className="diameter-popover-check" aria-hidden="true">
                          <CheckIcon size={13} />
                        </span>
                      )}
                    </div>
                    <span className="diameter-option-meta">
                      {item.count} {item.count === 1 ? 'voce' : 'voci'} · {fmt(item.meters)} m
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
        </div>
      )}
    </div>
  );
};
