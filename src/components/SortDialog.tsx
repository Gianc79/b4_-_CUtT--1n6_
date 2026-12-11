import React, { useState, useEffect } from 'react';
import { SortLevel } from '../types';
import {
  OfficeSortDirectionIcon,
  OfficeAddCircleIcon,
  OfficeRemoveCircleIcon,
} from './OfficeIcons';

interface SortDialogProps {
  isOpen: boolean;
  kind: 'stockDetail' | 'demandDetail';
  onClose: () => void;
  onApplySort: (levels: SortLevel[]) => void;
}

const SORT_FIELDS = [
  { value: 'diameter' as const, label: 'Diametro' },
  { value: 'qty' as const, label: 'Numero' },
  { value: 'length' as const, label: 'Lunghezza' },
];

const QUICK_SORT_PRESETS: { label: string; levels: SortLevel[] }[] = [
  {
    label: 'Ø ↑ · Lunghezza ↓',
    levels: [
      { field: 'diameter', direction: 'asc' },
      { field: 'length', direction: 'desc' },
    ],
  },
  {
    label: 'Ø ↓ · Lunghezza ↓',
    levels: [
      { field: 'diameter', direction: 'desc' },
      { field: 'length', direction: 'desc' },
    ],
  },
  {
    label: 'Lunghezza ↓',
    levels: [{ field: 'length', direction: 'desc' }],
  },
  {
    label: 'Numero ↓',
    levels: [{ field: 'qty', direction: 'desc' }],
  },
];

export const SortDialog: React.FC<SortDialogProps> = ({
  isOpen,
  kind,
  onClose,
  onApplySort,
}) => {
  const [levels, setLevels] = useState<SortLevel[]>([
    { field: 'diameter', direction: 'desc' },
    { field: 'length', direction: 'desc' },
  ]);

  useEffect(() => {
    if (isOpen) {
      setLevels([
        { field: 'diameter', direction: 'desc' },
        { field: 'length', direction: 'desc' },
      ]);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFieldChange = (index: number, field: 'diameter' | 'qty' | 'length') => {
    const updated = [...levels];
    updated[index] = { ...updated[index], field };
    setLevels(updated);
  };

  const handleToggleDirection = (index: number) => {
    const updated = [...levels];
    updated[index] = {
      ...updated[index],
      direction: updated[index].direction === 'asc' ? 'desc' : 'asc',
    };
    setLevels(updated);
  };

  const handleAddLevel = () => {
    if (levels.length >= SORT_FIELDS.length) return;
    const usedFields = new Set(levels.map(l => l.field));
    const available = SORT_FIELDS.find(f => !usedFields.has(f.value));
    if (available) {
      setLevels([...levels, { field: available.value, direction: 'desc' }]);
    }
  };

  const handleRemoveLevel = () => {
    if (levels.length > 1) {
      setLevels(levels.slice(0, -1));
    }
  };

  const handleQuickPreset = (presetLevels: SortLevel[]) => {
    onApplySort(presetLevels);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onApplySort(levels);
    onClose();
  };

  return (
    <div className="in-app-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="sort-dialog-title">
      <div className="in-app-modal sort-dialog-card" onClick={e => e.stopPropagation()}>
        <form onSubmit={handleSubmit}>
          <div className="in-app-modal-head">
            <h3 id="sort-dialog-title">
              {kind === 'stockDetail' ? 'Ordina Giacenza' : 'Ordina Richiesta'}
            </h3>
            <button
              type="button"
              className="in-app-modal-close"
              onClick={onClose}
              aria-label="Chiudi finestra ordina"
            >
              ×
            </button>
          </div>

          <div className="sort-presets-section">
            <div className="sort-section-caption">Ordinamento rapido</div>
            <div className="sort-presets-grid">
              {QUICK_SORT_PRESETS.map(preset => (
                <button
                  key={preset.label}
                  type="button"
                  className="sort-preset-btn"
                  onClick={() => handleQuickPreset(preset.levels)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="sort-divider-label">Personalizzato multi-livello</div>

          <div className="sort-levels-list">
            {levels.map((level, index) => {
              const usedElsewhere = new Set(
                levels.filter((_, i) => i !== index).map(l => l.field)
              );
              const options = SORT_FIELDS.filter(
                f => !usedElsewhere.has(f.value) || f.value === level.field
              );
              const isAsc = level.direction === 'asc';

              return (
                <div key={index} className="sort-level-row">
                  <span className="sort-level-label">
                    {index === 0 ? 'Ordina per' : 'Quindi per'}
                  </span>

                  <select
                    className="sort-level-select"
                    value={level.field}
                    onChange={e => handleFieldChange(index, e.target.value as any)}
                    aria-label={`Campo ordinamento livello ${index + 1}`}
                  >
                    {options.map(f => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    className="btn ghost small sort-dir-btn"
                    onClick={() => handleToggleDirection(index)}
                    title={isAsc ? 'Crescente (clicca per invertire)' : 'Decrescente (clicca per invertire)'}
                    aria-label={isAsc ? 'Ordinamento crescente' : 'Ordinamento decrescente'}
                  >
                    <OfficeSortDirectionIcon isAsc={isAsc} size={17} />
                    <span>{isAsc ? 'Cresc.' : 'Decr.'}</span>
                  </button>
                </div>
              );
            })}
          </div>

          <div className="sort-level-controls">
            <button
              type="button"
              className="btn ghost small"
              onClick={handleAddLevel}
              disabled={levels.length >= SORT_FIELDS.length}
            >
              <OfficeAddCircleIcon size={16} />
              <span>Aggiungi livello</span>
            </button>
            <button
              type="button"
              className="btn ghost small"
              onClick={handleRemoveLevel}
              disabled={levels.length <= 1}
            >
              <OfficeRemoveCircleIcon size={16} />
              <span>Rimuovi livello</span>
            </button>
          </div>

          <div className="in-app-modal-actions">
            <button type="button" className="btn neutral modal-btn-half" onClick={onClose}>
              Annulla
            </button>
            <button type="submit" className="btn primary modal-btn-half">
              Applica ordine
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
