import React from 'react';
import { OfficeExitIcon } from './OfficeIcons';

export interface ExitConfirmModalProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ExitConfirmModal: React.FC<ExitConfirmModalProps> = ({
  isOpen,
  onCancel,
  onConfirm,
}) => {
  if (!isOpen) return null;

  return (
    <div className="in-app-modal-backdrop exit-modal-backdrop">
      <div
        className="exit-confirm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="exit-modal-title"
        aria-describedby="exit-modal-desc"
        onClick={e => e.stopPropagation()}
      >
        <div className="exit-modal-icon-badge" aria-hidden="true">
          <OfficeExitIcon size={34} />
        </div>

        <h3 id="exit-modal-title" className="exit-modal-title">
          Uscire dall&apos;app?
        </h3>
        <p id="exit-modal-desc" className="exit-modal-subtitle">
          Vuoi chiudere TAGLIO BARRE C.A.?
        </p>

        <div className="exit-modal-actions">
          <button
            type="button"
            className="btn exit-modal-btn-cancel"
            onClick={onCancel}
          >
            Annulla
          </button>
          <button
            type="button"
            className="btn exit-modal-btn-confirm"
            onClick={onConfirm}
          >
            Esci
          </button>
        </div>
      </div>
    </div>
  );
};
