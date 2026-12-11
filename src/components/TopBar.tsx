import React, { useRef, useState, useEffect } from 'react';
import { ThemeMode } from '../types';
import { APP_NAME, APP_VERSION_LABEL } from '../utils/constants';
import {
  MenuDotsIcon,
  OfficeSaveIcon,
  OfficeSaveAsIcon,
  OfficeOpenFolderIcon,
  OfficeExitIcon,
  OfficeStockIcon,
  OfficeDemandIcon,
  OfficeSplitViewIcon,
  OfficeOptimizeIcon,
  OfficeGuideIcon,
  SunIcon,
  MoonIcon,
  BuildingIcon,
} from './OfficeIcons';

export type TabType = 'stock' | 'demand' | 'results' | 'help' | 'split';

interface TopBarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  onImportJson: (file: File) => void;
  onSave: () => void;
  onSaveAs: () => void;
  onRequestExit: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  projectName: string;
  onChangeProjectName: (name: string) => void;
  className?: string;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onTabChange,
  onImportJson,
  onSave,
  onSaveAs,
  onRequestExit,
  theme,
  onToggleTheme,
  projectName,
  onChangeProjectName,
  className,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      onImportJson(file);
    }
    e.target.value = '';
  };

  const handleImportClick = async () => {
    setMenuOpen(false);
    if (typeof (window as any).showOpenFilePicker === 'function') {
      try {
        const [handle] = await (window as any).showOpenFilePicker({
          multiple: false,
          types: [
            {
              description: `Dati ${APP_NAME}`,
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
      <div className="topbar-inner">
        {/* Zona 1: Brand compatto e leggibile */}
        <div className="topbar-brand">
          <img
            src="./icon-192.png"
            alt=""
            className="topbar-brand-icon"
            aria-hidden="true"
          />
          <div className="topbar-brand-text">
            <h1 className="topbar-title" title={APP_NAME}>
              {APP_NAME}
            </h1>
            <span
              className="topbar-subtitle"
              title={
                projectName.trim()
                  ? `${APP_VERSION_LABEL} · Commessa: ${projectName.trim()}`
                  : APP_VERSION_LABEL
              }
            >
              <span className="topbar-version">{APP_VERSION_LABEL}</span>
              {projectName.trim() && (
                <>
                  <span className="topbar-subtitle-sep" aria-hidden="true">·</span>
                  <span className="topbar-project-tag">{projectName.trim()}</span>
                </>
              )}
            </span>
          </div>
        </div>

        {/* Zona 2: Navigazione Desktop (riga unica) */}
        <nav className="desktop-nav" aria-label="Sezioni applicazione">
          <button
            type="button"
            className={activeTab === 'stock' ? 'active' : ''}
            onClick={() => onTabChange('stock')}
          >
            <OfficeStockIcon size={16} />
            <span>Giacenza</span>
          </button>
          <button
            type="button"
            className={activeTab === 'demand' ? 'active' : ''}
            onClick={() => onTabChange('demand')}
          >
            <OfficeDemandIcon size={16} />
            <span>Richiesta</span>
          </button>
          <button
            type="button"
            className={activeTab === 'split' ? 'active' : ''}
            onClick={() => onTabChange('split')}
            title="Visualizza Giacenza e Richiesta affiancate"
          >
            <OfficeSplitViewIcon size={16} />
            <span>Affiancata</span>
          </button>
          <button
            type="button"
            className={activeTab === 'results' ? 'active' : ''}
            onClick={() => onTabChange('results')}
          >
            <OfficeOptimizeIcon size={16} />
            <span>Ottimizza</span>
          </button>
          <button
            type="button"
            className={activeTab === 'help' ? 'active' : ''}
            onClick={() => onTabChange('help')}
            title="Guida rapida"
          >
            <OfficeGuideIcon size={16} />
            <span>Guida</span>
          </button>
        </nav>

        {/* Zona 3: Menu a 3 puntini + Esci immediato */}
        <div className="topbar-controls" role="toolbar" aria-label="Menu file e uscita">
          <div className="topbar-menu-wrap" ref={menuContainerRef}>
            <button
              type="button"
              className={`topbar-action-btn ${menuOpen ? 'is-open' : ''}`}
              onClick={() => setMenuOpen(prev => !prev)}
              aria-label="Menu opzioni e file"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              title="File, Commessa e Tema"
            >
              <MenuDotsIcon size={20} />
            </button>

            {menuOpen && (
              <div className="topbar-dropdown-menu" role="menu" aria-label="Azioni file e impostazioni">
                <div className="topbar-menu-section-label">Gestione file dati (.json)</div>

                <button
                  type="button"
                  role="menuitem"
                  className="topbar-menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    onSave();
                  }}
                >
                  <OfficeSaveIcon size={18} />
                  <div className="topbar-menu-item-text">
                    <span>Salva</span>
                    <small>Aggiorna il file di backup corrente</small>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="topbar-menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    onSaveAs();
                  }}
                >
                  <OfficeSaveAsIcon size={18} />
                  <div className="topbar-menu-item-text">
                    <span>Salva con nome</span>
                    <small>Esporta un nuovo backup .json</small>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="topbar-menu-item"
                  onClick={handleImportClick}
                >
                  <OfficeOpenFolderIcon size={18} />
                  <div className="topbar-menu-item-text">
                    <span>Apri file dati</span>
                    <small>Carica un backup .json salvato</small>
                  </div>
                </button>

                <div className="topbar-menu-divider" />

                <div className="topbar-menu-project-block">
                  <label htmlFor="topbar-project-input" className="topbar-menu-project-label">
                    <BuildingIcon size={14} />
                    <span>Commessa / Cantiere</span>
                  </label>
                  <input
                    id="topbar-project-input"
                    type="text"
                    className="topbar-menu-project-input"
                    value={projectName}
                    onChange={e => onChangeProjectName(e.target.value)}
                    placeholder="Es. Edificio B - Solaio P1"
                    maxLength={80}
                  />
                </div>

                <div className="topbar-menu-divider" />

                <button
                  type="button"
                  role="menuitem"
                  className="topbar-menu-item topbar-menu-theme-item"
                  onClick={onToggleTheme}
                >
                  {theme === 'dark' ? <SunIcon size={18} /> : <MoonIcon size={18} />}
                  <div className="topbar-menu-item-text">
                    <span>{theme === 'dark' ? 'Tema Chiaro' : 'Tema Scuro'}</span>
                    <small>
                      {theme === 'dark'
                        ? 'Alta leggibilità alla luce del sole'
                        : 'Ideale per officina e scarsa luce'}
                    </small>
                  </div>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            className="topbar-action-btn topbar-exit-btn"
            onClick={onRequestExit}
            title="Esci dall'app"
            aria-label="Esci dall'app"
          >
            <OfficeExitIcon size={20} />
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
      </div>
    </header>
  );
};
