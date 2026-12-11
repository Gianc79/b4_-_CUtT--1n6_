import React from 'react';
import {
  OfficeExportPrintIcon,
  OfficePdfExportIcon,
  OfficePngExportIcon,
  OfficeExcelFileIcon,
  PrinterIcon,
} from './OfficeIcons';

interface ExportPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExportExcel: () => void;
  onDownloadPdf: () => void;
  onPrintPdf: () => void;
  onExportPng: () => void;
}

export const ExportPlanModal: React.FC<ExportPlanModalProps> = ({
  isOpen,
  onClose,
  onExportExcel,
  onDownloadPdf,
  onPrintPdf,
  onExportPng,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="in-app-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exportPlanModalTitle"
      onClick={onClose}
    >
      <div
        className="in-app-modal export-plan-modal-card"
        onClick={e => e.stopPropagation()}
      >
        <div className="in-app-modal-head">
          <div className="modal-title-with-icon">
            <OfficeExportPrintIcon size={20} />
            <h3 id="exportPlanModalTitle">Esporta / Stampa Piano</h3>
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

        <div className="export-options-list">
          <button
            type="button"
            className="export-option-card is-primary"
            onClick={() => {
              onClose();
              setTimeout(() => onDownloadPdf(), 80);
            }}
          >
            <div className="export-option-icon pdf-accent" aria-hidden="true">
              <OfficePdfExportIcon size={22} />
            </div>
            <div className="export-option-body">
              <span className="export-option-title">Scarica PDF (A4)</span>
              <p className="export-option-desc">
                Salva direttamente il file .pdf pronto per cantiere, smartphone o invio email.
              </p>
            </div>
          </button>

          <button
            type="button"
            className="export-option-card"
            onClick={() => {
              onClose();
              setTimeout(() => onPrintPdf(), 80);
            }}
          >
            <div className="export-option-icon print-accent" aria-hidden="true">
              <PrinterIcon size={22} />
            </div>
            <div className="export-option-body">
              <span className="export-option-title">Stampa su stampante</span>
              <p className="export-option-desc">
                Apre l&apos;anteprima di stampa A4 con i diagrammi visivi ad alta definizione.
              </p>
            </div>
          </button>

          <button
            type="button"
            className="export-option-card"
            onClick={() => {
              onClose();
              setTimeout(() => onExportPng(), 80);
            }}
          >
            <div className="export-option-icon img-accent" aria-hidden="true">
              <OfficePngExportIcon size={22} />
            </div>
            <div className="export-option-body">
              <span className="export-option-title">Immagine PNG (alta risoluzione)</span>
              <p className="export-option-desc">
                Foglio unico con tutte le barre e quote di taglio, ideale per WhatsApp.
              </p>
            </div>
          </button>

          <button
            type="button"
            className="export-option-card"
            onClick={() => {
              onClose();
              setTimeout(() => onExportExcel(), 80);
            }}
          >
            <div className="export-option-icon excel-accent" aria-hidden="true">
              <OfficeExcelFileIcon size={22} />
            </div>
            <div className="export-option-body">
              <span className="export-option-title">Tabella Excel (.xlsx)</span>
              <p className="export-option-desc">
                Foglio operativo con sequenza cronologica, barre prelevate, tagli e sfridi.
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
