import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface HeaderCheckboxFilterOption {
  value: number;
  label: string;
  count: number;
}

interface HeaderCheckboxFilterProps {
  line1: string;
  line2: string;
  popoverTitle: string;
  options: HeaderCheckboxFilterOption[];
  selectedValues: number[];
  onChangeSelected: (next: number[]) => void;
  formatActiveLine2: (sortedSelected: number[]) => string;
  formatActiveTitle: (sortedSelected: number[]) => string;
  emptyTitle: string;
  ariaLabel: string;
  allLabel?: string;
  unitSingular?: string;
  unitPlural?: string;
  popoverWidth?: number;
}

export const HeaderCheckboxFilter: React.FC<HeaderCheckboxFilterProps> = ({
  line1,
  line2,
  popoverTitle,
  options,
  selectedValues,
  onChangeSelected,
  formatActiveLine2,
  formatActiveTitle,
  emptyTitle,
  ariaLabel,
  allLabel = 'Seleziona tutti',
  unitSingular = 'valore',
  unitPlural = 'valori',
  popoverWidth = 228,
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

  const selectedSet = useMemo(() => new Set(selectedValues), [selectedValues]);
  const sortedSelected = useMemo(
    () => [...selectedValues].sort((a, b) => a - b),
    [selectedValues]
  );
  const isFiltered = selectedValues.length > 0;

  const totalCount = useMemo(
    () => options.reduce((sum, opt) => sum + opt.count, 0),
    [options]
  );

  const updatePopoverPosition = () => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const vv = window.visualViewport;
    const vw = vv?.width || window.innerWidth || document.documentElement.clientWidth;
    const vh = vv?.height || window.innerHeight || document.documentElement.clientHeight;
    const margin = 10;
    const width = Math.min(popoverWidth, vw - margin * 2);
    const maxLeft = Math.max(margin, vw - width - margin);
    const left = Math.max(margin, Math.min(rect.left, maxLeft));
    const top = Math.max(margin, Math.min(rect.bottom + 6, Math.max(margin, vh - 190)));
    const maxHeight = Math.max(170, vh - top - 14);
    setPopoverPos({ top, left, width, maxHeight });
  };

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

  const handleToggleValue = (val: number) => {
    const next = new Set(selectedValues);
    if (next.has(val)) {
      next.delete(val);
    } else {
      next.add(val);
    }
    onChangeSelected(Array.from(next).sort((a, b) => a - b));
  };

  const handleSelectAll = () => {
    onChangeSelected([]);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`th-filter-btn ${isFiltered ? 'is-filtered' : ''} ${
          isOpen ? 'is-open' : ''
        }`.trim()}
        onClick={() => {
          if (!isOpen) updatePopoverPosition();
          setIsOpen(prev => !prev);
        }}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={isFiltered ? formatActiveTitle(sortedSelected) : ariaLabel}
        title={isFiltered ? formatActiveTitle(sortedSelected) : emptyTitle}
      >
        <span className="th-filter-labels">
          <span className="th-line1">{line1}</span>
          <span className="th-line2">
            {isFiltered ? formatActiveLine2(sortedSelected) : line2}
          </span>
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
            className="th-filter-popover"
            role="dialog"
            aria-label={popoverTitle}
            style={{
              top: `${popoverPos.top}px`,
              left: `${popoverPos.left}px`,
              width: `${popoverPos.width}px`,
              maxHeight: `${popoverPos.maxHeight}px`,
            }}
          >
            <div className="th-filter-popover-head">
              <span className="th-filter-popover-title">{popoverTitle}</span>
              <span className="th-filter-popover-sub">
                {options.length}{' '}
                {options.length === 1 ? unitSingular : unitPlural}
              </span>
            </div>

            <label
              className={`th-filter-option th-filter-option-all ${
                !isFiltered ? 'is-selected' : ''
              }`.trim()}
            >
              <span className="th-filter-option-left">
                <input
                  type="checkbox"
                  className="table-checkbox th-filter-checkbox"
                  checked={!isFiltered}
                  onChange={handleSelectAll}
                />
                <span>{allLabel}</span>
              </span>
              <span className="th-filter-option-count">{totalCount}</span>
            </label>

            <div className="th-filter-option-list" role="group" aria-label={popoverTitle}>
              {options.map(opt => {
                const isSelected = selectedSet.has(opt.value);
                return (
                  <label
                    key={opt.value}
                    className={`th-filter-option ${isSelected ? 'is-selected' : ''}`.trim()}
                  >
                    <span className="th-filter-option-left">
                      <input
                        type="checkbox"
                        className="table-checkbox th-filter-checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleValue(opt.value)}
                      />
                      <span>{opt.label}</span>
                    </span>
                    <span className="th-filter-option-count">{opt.count}</span>
                  </label>
                );
              })}
            </div>

            <div className="th-filter-popover-foot">
              <button
                type="button"
                className="btn xs ghost th-filter-foot-btn"
                onClick={handleSelectAll}
                disabled={!isFiltered}
              >
                Azzera
              </button>
              <button
                type="button"
                className="btn xs primary th-filter-foot-btn"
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
