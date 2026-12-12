import React, { useEffect, useState } from 'react';
import { TableExportFormat } from '../utils/excel';
import { OfficeExportPrintIcon } from './OfficeIcons';

interface ExportTableModalProps {
  isOpen: boolean;
  kind: 'stockDetail' | 'demandDetail';
  onClose: () => void;
  onExport: (format: TableExportFormat) => void;
}

const EXPORT_FORMAT_OPTIONS: {
  value: TableExportFormat;
  title: string;
  subtitle: string;
}[] = [
  {
    value: 'xlsx',
    title: 'Excel (.xlsx)',
    subtitle: "Tabella Excel formattata e pronta all'uso",
  },
  {
    value: 'json',
    title: 'JSON (.json)',
    subtitle:
      "Dataset strutturato con tipi nativi, ideale per l'importazione e l'analisi su piattaforme BI",
  },
  {
    value: 'csv',
    title: 'CSV (.csv)',
    subtitle:
      "File tabellare UTF-8, universale per l'importazione su fogli di calcolo e piattaforme BI",
  },
];

export const ExportTableModal: React.FC<ExportTableModalProps> = ({
  isOpen,
  kind,
  onClose,
  onExport,
}) => {
  const [selectedFormat, setSelectedFormat] = useState<TableExportFormat>('xlsx');

  useEffect(() => {
    if (isOpen) {
      setSelectedFormat('xlsx');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const tableLabel = kind === 'stockDetail' ? 'Giacenza' : 'Richiesta';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onClose();
    onExport(selectedFormat);
  };

  return (
    <div
      className="in-app-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-table-modal-title"
    >
      <div
        className="in-app-modal export-table-modal-card"
        onClick={e => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit}>
          <div className="in-app-modal-head sort-dialog-head">
            <div className="modal-title-with-icon">
              <OfficeExportPrintIcon size={20} />
              <h3 id="export-table-modal-title">Esporta {tableLabel}</h3>
            </div>
            <button
              type="button"
              className="in-app-modal-close"
              onClick={onClose}
              aria-label="Chiudi finestra esportazione"
            >
              ×
            </button>
          </div>

          <div
            className="export-format-radio-list"
            role="radiogroup"
            aria-label={`Formato di esportazione per ${tableLabel}`}
          >
            {EXPORT_FORMAT_OPTIONS.map(option => {
              const isSelected = selectedFormat === option.value;
              return (
                <label
                  key={option.value}
                  className={`export-format-radio-card ${isSelected ? 'is-selected' : ''}`.trim()}
                >
                  <input
                    type="radio"
                    name="table-export-format"
                    className="export-format-radio-input"
                    value={option.value}
                    checked={isSelected}
                    onChange={() => setSelectedFormat(option.value)}
                  />
                  <span className="export-format-radio-body">
                    <strong className="export-format-radio-title">{option.title}</strong>
                    <span className="export-format-radio-subtitle">{option.subtitle}</span>
                  </span>
                </label>
              );
            })}
          </div>

          <div className="in-app-modal-actions">
            <button
              type="button"
              className="btn neutral modal-btn-half"
              onClick={onClose}
            >
              Annulla
            </button>
            <button type="submit" className="btn primary modal-btn-half">
              Esporta
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
