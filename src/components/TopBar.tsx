import React, { useRef, useState, useEffect } from 'react';
import { ThemeMode } from '../types';
import {
  APP_NAME,
  DEFAULT_STEEL_SPECIFIC_WEIGHT,
  MAX_PROJECT_NAME_LENGTH,
  MAX_STEEL_SPECIFIC_WEIGHT,
  MIN_STEEL_SPECIFIC_WEIGHT,
} from '../utils/constants';
import {
  formatSteelSpecificWeight,
  intFmt,
  parseSteelSpecificWeightInput,
} from '../utils/math';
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
  SteelWeightIcon,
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
  steelSpecificWeight: number;
  onChangeSteelSpecificWeight: (value: number) => void;
  hasStaleResults?: boolean;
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
  steelSpecificWeight,
  onChangeSteelSpecificWeight,
  hasStaleResults = false,
  className,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [projectLimitNotice, setProjectLimitNotice] = useState(false);
  const [densityDraft, setDensityDraft] = useState(() =>
    formatSteelSpecificWeight(steelSpecificWeight)
  );
  const [densityError, setDensityError] = useState(false);
  const [isEditingDensity, setIsEditingDensity] = useState(false);

  useEffect(() => {
    if (!isEditingDensity) {
      setDensityDraft(formatSteelSpecificWeight(steelSpecificWeight));
      setDensityError(false);
    }
  }, [steelSpecificWeight, isEditingDensity]);

  useEffect(() => {
    if (!menuOpen) {
      setProjectLimitNotice(false);
      setIsEditingDensity(false);
      setDensityDraft(formatSteelSpecificWeight(steelSpecificWeight));
      setDensityError(false);
      return;
    }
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
  }, [menuOpen, steelSpecificWeight]);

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

  const handleProjectInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[\r\n]+/g, ' ');
    if (raw.length > MAX_PROJECT_NAME_LENGTH) {
      setProjectLimitNotice(true);
      onChangeProjectName(raw.slice(0, MAX_PROJECT_NAME_LENGTH));
      return;
    }
    setProjectLimitNotice(raw.length === MAX_PROJECT_NAME_LENGTH);
    onChangeProjectName(raw);
  };

  const handleProjectKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (
      projectName.length >= MAX_PROJECT_NAME_LENGTH &&
      e.key.length === 1 &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey
    ) {
      const target = e.currentTarget;
      const hasSelection =
        target.selectionStart !== null &&
        target.selectionEnd !== null &&
        target.selectionEnd > target.selectionStart;
      if (!hasSelection) {
        setProjectLimitNotice(true);
      }
    }
  };

  const handleDensityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (!/^[\d.,\s]*$/.test(raw)) return;
    setDensityDraft(raw);
    const parsed = parseSteelSpecificWeightInput(raw);
    if (parsed !== null) {
      setDensityError(false);
      onChangeSteelSpecificWeight(parsed);
    } else {
      setDensityError(raw.trim().length > 0);
    }
  };

  const commitDensityDraft = () => {
    setIsEditingDensity(false);
    const trimmed = densityDraft.trim();
    if (!trimmed) {
      onChangeSteelSpecificWeight(DEFAULT_STEEL_SPECIFIC_WEIGHT);
      setDensityDraft(formatSteelSpecificWeight(DEFAULT_STEEL_SPECIFIC_WEIGHT));
      setDensityError(false);
      return;
    }
    const parsed = parseSteelSpecificWeightInput(trimmed);
    if (parsed !== null) {
      onChangeSteelSpecificWeight(parsed);
      setDensityDraft(formatSteelSpecificWeight(parsed));
      setDensityError(false);
    } else {
      setDensityDraft(formatSteelSpecificWeight(steelSpecificWeight));
      setDensityError(false);
    }
  };

  const trimmedProjectName = projectName.trim();
  const isCustomDensity = steelSpecificWeight !== DEFAULT_STEEL_SPECIFIC_WEIGHT;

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
            {trimmedProjectName && (
              <span
                className="topbar-subtitle"
                title={`Commessa: ${trimmedProjectName}`}
              >
                <span className="topbar-project-tag">{trimmedProjectName}</span>
              </span>
            )}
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
            className={`desktop-nav-opt-btn ${activeTab === 'results' ? 'active' : ''}`.trim()}
            onClick={() => onTabChange('results')}
            title={
              hasStaleResults
                ? 'Dati modificati dopo l’ultima ottimizzazione: piano da aggiornare'
                : undefined
            }
          >
            <OfficeOptimizeIcon size={16} />
            <span>Ottimizza</span>
            {hasStaleResults && (
              <span className="nav-stale-dot" aria-label="Piano non aggiornato" />
            )}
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
              title="File e Opzioni"
            >
              <MenuDotsIcon size={26} />
            </button>

            {menuOpen && (
              <div className="topbar-dropdown-menu" role="menu" aria-label="Azioni file e opzioni">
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

                <div className="topbar-menu-section-label">Opzioni</div>

                <div className="topbar-menu-project-block">
                  <div className="topbar-menu-field-head">
                    <label htmlFor="topbar-project-input" className="topbar-menu-project-label">
                      <BuildingIcon size={14} />
                      <span>Commessa / Cantiere</span>
                    </label>
                    <span
                      className={`topbar-menu-char-counter ${
                        projectName.length >= MAX_PROJECT_NAME_LENGTH ? 'is-limit' : ''
                      }`}
                    >
                      {projectName.length}/{MAX_PROJECT_NAME_LENGTH}
                    </span>
                  </div>
                  <input
                    id="topbar-project-input"
                    type="text"
                    className={`topbar-menu-project-input ${
                      projectLimitNotice ? 'is-warn' : ''
                    }`.trim()}
                    value={projectName}
                    onChange={handleProjectInputChange}
                    onKeyDown={handleProjectKeyDown}
                    placeholder="Es. Edificio B - Solaio P1"
                    maxLength={MAX_PROJECT_NAME_LENGTH}
                    aria-describedby="topbar-project-hint"
                  />
                  {projectLimitNotice && (
                    <span id="topbar-project-hint" className="topbar-menu-field-hint is-warn">
                      Limite {MAX_PROJECT_NAME_LENGTH} caratteri per visualizzazione su una riga.
                    </span>
                  )}
                </div>

                <div className="topbar-menu-project-block">
                  <div className="topbar-menu-field-head">
                    <label htmlFor="topbar-density-input" className="topbar-menu-project-label">
                      <SteelWeightIcon size={14} />
                      <span>Peso specifico acciaio</span>
                    </label>
                    {isCustomDensity && (
                      <button
                        type="button"
                        className="topbar-menu-reset-link"
                        onClick={() => {
                          onChangeSteelSpecificWeight(DEFAULT_STEEL_SPECIFIC_WEIGHT);
                          setDensityDraft(formatSteelSpecificWeight(DEFAULT_STEEL_SPECIFIC_WEIGHT));
                          setDensityError(false);
                        }}
                      >
                        Predefinito
                      </button>
                    )}
                  </div>
                  <div className="topbar-menu-unit-input-wrap">
                    <input
                      id="topbar-density-input"
                      type="text"
                      inputMode="decimal"
                      className={`topbar-menu-project-input topbar-menu-unit-input ${
                        densityError ? 'is-error' : ''
                      }`.trim()}
                      value={densityDraft}
                      onFocus={() => setIsEditingDensity(true)}
                      onChange={handleDensityChange}
                      onBlur={commitDensityDraft}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.currentTarget.blur();
                        }
                      }}
                      placeholder="7.850"
                      aria-invalid={densityError}
                      aria-describedby="topbar-density-hint"
                    />
                    <span className="topbar-menu-unit-suffix" aria-hidden="true">
                      kg/m³
                    </span>
                  </div>
                  {densityError && (
                    <span id="topbar-density-hint" className="topbar-menu-field-hint is-error">
                      Inserire un valore tra {intFmt(MIN_STEEL_SPECIFIC_WEIGHT)} e{' '}
                      {intFmt(MAX_STEEL_SPECIFIC_WEIGHT)} kg/m³.
                    </span>
                  )}
                </div>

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
            <OfficeExitIcon size={26} />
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
