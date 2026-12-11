import React, { useRef } from 'react';
import {
  OfficeSaveIcon,
  OfficeSaveAsIcon,
  OfficeOpenFolderIcon,
  OfficeExitIcon,
  OfficeStockIcon,
  OfficeDemandIcon,
  OfficeSplitViewIcon,
  OfficeOptimizeIcon,
  OfficeGuideIcon,
} from './OfficeIcons';

export type TabType = 'stock' | 'demand' | 'results' | 'help' | 'split';

interface TopBarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  onImportJson: (file: File) => void;
  onSave: () => void;
  onSaveAs: () => void;
  onRequestExit: () => void;
  className?: string;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onTabChange,
  onImportJson,
  onSave,
  onSaveAs,
  onRequestExit,
  className,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      onImportJson(file);
    }
    e.target.value = '';
  };

  const handleImportClick = async () => {
    if (typeof (window as any).showOpenFilePicker === 'function') {
      try {
        const [handle] = await (window as any).showOpenFilePicker({
          multiple: false,
          types: [
            {
              description: 'Dati TAGLIO BARRE C.A.',
              accept: { 'application/json': ['.json'] },
            },
          ],
        });
        const file = await handle.getFile();
        onImportJson(file);
        return;
      } catch (e: any) {
        if (e && e.name === 'AbortError') return;
      }
    }
    fileInputRef.current?.click();
  };

  return (
    <header className={`topbar ${className || ''}`.trim()}>
      {/* Fascia superiore v. 1.45: Icona app, titolo/sottotitolo compatti, 4 icone affiancate sulla stessa riga con Esci all'estrema destra */}
      <div className="brandline-v132">
        <div className="brand-header-content">
          {/* Icona dell'app */}
          <div className="brandmark-app-icon" aria-hidden="true">
            <img
              src="./icon-192.png"
              alt=""
              className="brandmark-app-icon-img"
            />
          </div>

          {/* Gruppo Titolo + Sottotitolo */}
          <div className="brand-titles-column">
            <div className="brand-title-row">
              <h1 className="brand-app-name">
                TAGLIO BARRE C.A. <span className="brand-version-inline">v. 1.47</span>
              </h1>
            </div>
            <p className="brand-subtitle-twolines-v132">
              Gestione ottimizzata{' '}
              <br className="brand-subtitle-br" />
              del Piano di Taglio.
            </p>
          </div>
        </div>

        {/* 4 icone affiancate tutte sulla stessa riga con Esci all'estrema destra (v. 1.45) */}
        <div className="topbar-actions-group" role="toolbar" aria-label="Operazioni file e uscita">
          <div className="topbar-circular-actions-bottom">
            {/* 1) Salva: Floppy disk Fluent */}
            <button
              className="topbar-circular-btn"
              type="button"
              onClick={onSave}
              title="Salva modifiche correnti"
              aria-label="Salva"
            >
              <OfficeSaveIcon size={26} />
            </button>

            {/* 2) Salva con nome: Floppy disk con matita Fluent */}
            <button
              className="topbar-circular-btn"
              type="button"
              onClick={onSaveAs}
              title="Salva con nome (.json)"
              aria-label="Salva con nome"
            >
              <OfficeSaveAsIcon size={26} />
            </button>

            {/* 3) Apri: Cartella oro aperta Fluent */}
            <button
              className="topbar-circular-btn"
              type="button"
              onClick={handleImportClick}
              title="Apri file dati (.json)"
              aria-label="Apri file dati JSON"
            >
              <OfficeOpenFolderIcon size={26} />
            </button>

            <input
              ref={fileInputRef}
              className="file-input"
              type="file"
              id="importJsonFile"
              accept="application/json,.json"
              onChange={handleFileChange}
            />
          </div>

          {/* 4) Esci all'estrema destra sulla stessa riga */}
          <div className="topbar-exit-action">
            <button
              className="topbar-circular-btn topbar-exit-btn"
              type="button"
              onClick={onRequestExit}
              title="Esci dall'app"
              aria-label="Esci dall'app"
            >
              <OfficeExitIcon size={26} />
            </button>
          </div>
        </div>
      </div>

      {/* Navigazione Desktop (visibile su schermi >= 768px) */}
      <nav className="nav topbar-nav desktop-nav" aria-label="Sezioni applicazione">
        <button
          type="button"
          className={activeTab === 'stock' ? 'active' : ''}
          onClick={() => onTabChange('stock')}
        >
          <span className="nicon">
            <OfficeStockIcon size={18} />
          </span>
          Giacenza
        </button>
        <button
          type="button"
          className={activeTab === 'demand' ? 'active' : ''}
          onClick={() => onTabChange('demand')}
        >
          <span className="nicon">
            <OfficeDemandIcon size={18} />
          </span>
          Richiesta
        </button>
        <button
          type="button"
          className={activeTab === 'split' ? 'active split-tab-btn' : 'split-tab-btn'}
          onClick={() => onTabChange('split')}
          title="Visualizza Giacenza e Richiesta affiancate"
        >
          <span className="nicon">
            <OfficeSplitViewIcon size={18} />
          </span>
          Vista Affiancata
        </button>
        <button
          type="button"
          className={activeTab === 'results' ? 'active' : ''}
          onClick={() => onTabChange('results')}
        >
          <span className="nicon">
            <OfficeOptimizeIcon size={18} />
          </span>
          Ottimizza
        </button>
        <button
          type="button"
          className={activeTab === 'help' ? 'active' : ''}
          onClick={() => onTabChange('help')}
          aria-label="Guida rapida"
          title="Guida rapida"
        >
          <span className="nicon">
            <OfficeGuideIcon size={18} />
          </span>
          <span className="nav-label">Guida</span>
        </button>
      </nav>
    </header>
  );
};
