import React, { useState, useEffect } from 'react';
import { MasterRow } from '../types';
import { parseClipboardRows } from '../utils/excel';
import { ClipboardPasteIcon } from './OfficeIcons';

interface PasteModalProps {
  isOpen: boolean;
  label: string;
  initialText?: string;
  onClose: () => void;
  onImportRows: (rows: MasterRow[], mode: 'append' | 'replace') => void;
}

export const PasteModal: React.FC<PasteModalProps> = ({
  isOpen,
  label,
  initialText = '',
  onClose,
  onImportRows,
}) => {
  const [rawText, setRawText] = useState(initialText);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setRawText(initialText);
      setError(null);
    }
  }, [isOpen, initialText]);

  if (!isOpen) return null;

  const handleApply = (mode: 'append' | 'replace') => {
    try {
      const parsed = parseClipboardRows(rawText);
      setError(null);
      onImportRows(parsed, mode);
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Formato dati non valido.');
    }
  };

  return (
    <div className="in-app-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="paste-modal-title">
      <div className="in-app-modal paste-modal-card" onClick={e => e.stopPropagation()}>
        <div className="in-app-modal-head sort-dialog-head">
          <div className="modal-title-with-icon">
            <ClipboardPasteIcon size={20} />
            <h3 id="paste-modal-title">Incolla da Excel — {label}</h3>
          </div>
          <button
            type="button"
            className="in-app-modal-close"
            onClick={onClose}
            aria-label="Chiudi finestra"
          >
            ×
          </button>
        </div>

        <div className="in-app-modal-body">
          <p className="paste-modal-hint">
            Copia le colonne <strong>Diametro [mm]</strong>, <strong>Numero [nr]</strong> e{' '}
            <strong>Lunghezza [cm]</strong> da Excel o Fogli e incollale qui sotto (una riga per elemento):
          </p>
          <textarea
            className="paste-textarea"
            rows={6}
            value={rawText}
            onChange={e => {
              setRawText(e.target.value);
              if (error) setError(null);
            }}
            placeholder={'12\t20\t600\n16\t15\t1200\n10\t40\t350'}
            autoFocus
          />
          {error && <div className="paste-error-box" role="alert">{error}</div>}
        </div>

        <div className="in-app-modal-actions paste-modal-actions">
          <button type="button" className="btn neutral" onClick={onClose}>
            Annulla
          </button>
          <button
            type="button"
            className="btn outline"
            disabled={!rawText.trim()}
            onClick={() => handleApply('append')}
          >
            Accoda righe
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={!rawText.trim()}
            onClick={() => handleApply('replace')}
          >
            Sostituisci tabella
          </button>
        </div>
      </div>
    </div>
  );
};
