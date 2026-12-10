import React from 'react';
import {
  OfficeExportPrintIcon,
  OfficePdfExportIcon,
  OfficePngExportIcon,
  OfficeExcelFileIcon,
} from './OfficeIcons';

interface ExportPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExportExcel: () => void;
  onExportPdf: () => void;
  onExportPng: () => void;
}

export const ExportPlanModal: React.FC<ExportPlanModalProps> = ({
  isOpen,
  onClose,
  onExportExcel,
  onExportPdf,
  onExportPng,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="in-app-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exportPlanModalTitle"
    >
      <div
        className="in-app-modal export-plan-modal-card"
        onClick={e => e.stopPropagation()}
      >
        {/* Header modale con titolo percepibile e 'x' allineata verticalmente all'estrema dx */}
        <div className="export-plan-modal-header">
          <div className="export-plan-title-group">
            <span className="export-plan-header-icon" aria-hidden="true">
              <OfficeExportPrintIcon size={28} />
            </span>
            <h3 id="exportPlanModalTitle" className="export-plan-modal-title">
              Esporta / Stampa
            </h3>
          </div>
          <button
            type="button"
            className="in-app-modal-close-btn"
            onClick={onClose}
            aria-label="Chiudi finestra"
          >
            ×
          </button>
        </div>

        {/* 3 Opzioni di esportazione nel nuovo ordine a, b, c richiesto */}
        <div className="export-options-list">
          {/* a) Stampa / Salva come PDF */}
          <button
            type="button"
            className="export-option-card recommended-export"
            onClick={() => {
              onClose();
              setTimeout(() => {
                onExportPdf();
              }, 100);
            }}
          >
            <div className="export-option-top-row">
              <div className="export-option-icon-box pdf-icon-bg" aria-hidden="true">
                <OfficePdfExportIcon size={38} />
              </div>
              <span className="export-option-title">Stampa / Salva come PDF</span>
            </div>
            <p className="export-option-desc">
              Diagrammi Visivi in formato PDF ad alta definizione, identici alla grafica a video con colori pieni e pronti per la stampa A4 o il salvataggio.
            </p>
          </button>

          {/* b) Esporta Diagrammi Visivi come immagine */}
          <button
            type="button"
            className="export-option-card"
            onClick={() => {
              onClose();
              setTimeout(() => {
                onExportPng();
              }, 100);
            }}
          >
            <div className="export-option-top-row">
              <div className="export-option-icon-box img-icon-bg" aria-hidden="true">
                <OfficePngExportIcon size={38} />
              </div>
              <span className="export-option-title">Esporta Diagrammi Visivi come immagine</span>
            </div>
            <p className="export-option-desc">
              Grafica ad alta risoluzione con barre e quote di taglio, ideale per la condivisione rapida su smartphone e WhatsApp.
            </p>
          </button>

          {/* c) Esporta Tabella in Excel */}
          <button
            type="button"
            className="export-option-card"
            onClick={() => {
              onClose();
              setTimeout(() => {
                onExportExcel();
              }, 100);
            }}
          >
            <div className="export-option-top-row">
              <div className="export-option-icon-box excel-icon-bg" aria-hidden="true">
                <OfficeExcelFileIcon size={38} />
              </div>
              <span className="export-option-title">Esporta Tabella in Excel</span>
            </div>
            <p className="export-option-desc">
              Tabella completa con tutte le operazioni cronologiche, le barre prelevate, i tagli e gli sfridi.
            </p>
          </button>
        </div>
      </div>
    </div>
  );
};
