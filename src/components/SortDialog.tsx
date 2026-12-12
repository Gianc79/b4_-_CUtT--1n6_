import React, { useState, useEffect } from 'react';
import { SortLevel } from '../types';
import {
  OfficeInfoIcon,
  OfficeSortDirectionIcon,
  OfficeAddCircleIcon,
  OfficeRemoveCircleIcon,
} from './OfficeIcons';

interface SortDialogProps {
  isOpen: boolean;
  kind: 'stockDetail' | 'demandDetail';
  currentLevels?: SortLevel[] | null;
  onClose: () => void;
  onApplySort: (levels: SortLevel[]) => void;
}

const SORT_FIELDS = [
  { value: 'diameter' as const, label: 'Diametro' },
  { value: 'qty' as const, label: 'Numero' },
  { value: 'length' as const, label: 'Lunghezza' },
];

const SORT_FIELD_LABELS: Record<SortLevel['field'], string> = {
  diameter: 'Diametro',
  qty: 'Numero',
  length: 'Lunghezza',
};

const DEFAULT_SORT_LEVELS: SortLevel[] = [
  { field: 'diameter', direction: 'desc' },
  { field: 'length', direction: 'desc' },
];

function formatSortLevelLabel(level: SortLevel): string {
  return `${SORT_FIELD_LABELS[level.field]} ${
    level.direction === 'asc' ? 'crescente (↑)' : 'decrescente (↓)'
  }`;
}

export const SortDialog: React.FC<SortDialogProps> = ({
  isOpen,
  kind,
  currentLevels,
  onClose,
  onApplySort,
}) => {
  const [levels, setLevels] = useState<SortLevel[]>(DEFAULT_SORT_LEVELS);

  useEffect(() => {
    if (isOpen) {
      if (currentLevels && currentLevels.length > 0) {
        setLevels(currentLevels.map(l => ({ ...l })));
      } else {
        setLevels(DEFAULT_SORT_LEVELS.map(l => ({ ...l })));
      }
    }
  }, [isOpen, currentLevels]);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onApplySort(levels);
    onClose();
  };

  return (
    <div className="in-app-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="sort-dialog-title">
      <div className="in-app-modal sort-dialog-card" onClick={e => e.stopPropagation()}>
        <form onSubmit={handleSubmit}>
          <div className="in-app-modal-head sort-dialog-head">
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

          <div className="sort-current-section">
            <div className="sort-current-strip" role="status">
              <span className="sort-current-icon" aria-hidden="true">
                <OfficeInfoIcon size={18} />
              </span>
              <div className="sort-current-body">
                <strong className="sort-current-label">Configurazione corrente:</strong>
                {currentLevels && currentLevels.length > 0 ? (
                  currentLevels.map((level, idx) => (
                    <span key={`${level.field}-${idx}`} className="sort-current-line">
                      {formatSortLevelLabel(level)}
                    </span>
                  ))
                ) : (
                  <span className="sort-current-line">
                    Nessun ordinamento applicato (ordine di inserimento).
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="sort-divider-label">Ordinamento multi-livello</div>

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
                    <OfficeSortDirectionIcon isAsc={isAsc} size={19} />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="sort-level-controls">
            <button
              type="button"
              className="btn ghost small sort-control-btn"
              onClick={handleAddLevel}
              disabled={levels.length >= SORT_FIELDS.length}
            >
              <OfficeAddCircleIcon size={16} />
              <span>Aggiungi livello</span>
            </button>
            <button
              type="button"
              className="btn ghost small sort-control-btn"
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
