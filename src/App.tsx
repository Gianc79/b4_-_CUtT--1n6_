import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { AppState, MasterRow, OptimizationDataSnapshot, SortLevel, ThemeMode } from './types';
import {
  blankMaster,
  buildOptimizationDataSnapshot,
  inputNumber,
  isBlankMaster,
  n,
  newId,
  sanitizeSteelSpecificWeight,
  validDiameter,
  validMasterRows,
} from './utils/math';
import {
  APP_NAME,
  APP_VERSION_LABEL,
  DEFAULT_STEEL_SPECIFIC_WEIGHT,
  MAX_PROJECT_NAME_LENGTH,
} from './utils/constants';
import { normalizeResultRows, runOptimization } from './utils/optimizer';
import {
  loadState,
  loadTheme,
  normalizeNewState,
  saveAsAppFile,
  saveCurrentFile,
  saveState,
  saveTheme,
} from './utils/storage';
import {
  exportMasterTable,
  exportPlanXls,
  parseMasterXls,
  TableExportFormat,
} from './utils/excel';
import { TabType, TopBar } from './components/TopBar';
import { BottomNav } from './components/BottomNav';
import { MasterTable } from './components/MasterTable';
import { ResultsView, SelectedStockItem } from './components/ResultsView';
import { HelpView } from './components/HelpView';
import { SortDialog } from './components/SortDialog';
import { ExportTableModal } from './components/ExportTableModal';
import { Toast } from './components/Toast';
import { ScrollToTop } from './components/ScrollToTop';
import { Capacitor, PluginListenerHandle } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { StatusBar } from '@capacitor/status-bar';
import { ConfirmModal } from './components/ConfirmModal';
import { ExitConfirmModal } from './components/ExitConfirmModal';
import { OfficeExcelImportIcon, OfficePlayOptimizeIcon } from './components/OfficeIcons';
import { SplashScreen } from './components/SplashScreen';
import { animateScrollTop, useKeyboardScroll } from './hooks/useKeyboardScroll';

export const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
  }, []);
  const [state, setState] = useState<AppState>(() => loadState());
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [activeTab, setActiveTab] = useState<TabType>('stock');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [importErrorModal, setImportErrorModal] = useState<{ title: string; message: string } | null>(null);
  const [optimizationOutcomeModal, setOptimizationOutcomeModal] = useState<{ title: string; message: string } | null>(null);
  const [pendingXlsImport, setPendingXlsImport] = useState<{
    kind: 'stockDetail' | 'demandDetail';
    rows: MasterRow[];
    label: string;
  } | null>(null);
  const [pendingJsonImport, setPendingJsonImport] = useState<AppState | null>(null);
  const [lastOptimizationSnapshot, setLastOptimizationSnapshot] = useState<{
    stockDetail: MasterRow[];
    demandDetail: MasterRow[];
    result: any;
    completedOperationKeys: string[];
    postOptimizationSnapshot?: OptimizationDataSnapshot | null;
  } | null>(null);
  const [sortKind, setSortKind] = useState<'stockDetail' | 'demandDetail' | null>(null);
  const [exportTableKind, setExportTableKind] = useState<'stockDetail' | 'demandDetail' | null>(
    null
  );
  const [lastSortLevels, setLastSortLevels] = useState<{
    stockDetail: SortLevel[] | null;
    demandDetail: SortLevel[] | null;
  }>({
    stockDetail: null,
    demandDetail: null,
  });
  const [showExitModal, setShowExitModal] = useState<boolean>(false);
  const [confirmOptimizeModalOpen, setConfirmOptimizeModalOpen] = useState<boolean>(false);
  const [stockFilterDiameters, setStockFilterDiameters] = useState<number[]>([]);
  const [demandFilterDiameters, setDemandFilterDiameters] = useState<number[]>([]);

  // Modalità smartphone orizzontale (Landscape mobile): auto-hide barre a scroll
  const [isLandscapeMobile, setIsLandscapeMobile] = useState<boolean>(false);
  const [showLandscapeTopBar, setShowLandscapeTopBar] = useState<boolean>(false);
  const [showLandscapeBottomNav, setShowLandscapeBottomNav] = useState<boolean>(false);
  const landscapeHideTimerRef = useRef<number | null>(null);
  const lastScrollYRef = useRef<number>(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const { keyboardHeight } = useKeyboardScroll(scrollContainerRef);

  const toastTimerRef = useRef<number | null>(null);
  const latestStateRef = useRef<AppState>(state);
  latestStateRef.current = state;

  // Applica e memorizza il tema Chiaro / Scuro
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0b111b' : '#0f2942');
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const dismissToast = () => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastMessage(null);
  };

  const showToast = (msg: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3600);
  };

  // Salvataggio locale con debounce (300ms) + flush immediato su chiusura/cambio scheda
  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveState(state);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    const flushState = () => {
      saveState(latestStateRef.current);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') flushState();
    };
    window.addEventListener('beforeunload', flushState);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('beforeunload', flushState);
      document.removeEventListener('visibilitychange', handleVisibility);
      flushState();
    };
  }, []);

  // Modalità schermo intero immersiva su piattaforma nativa Capacitor (Android)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let isDisposed = false;
    let appStateHandle: PluginListenerHandle | null = null;

    const enableImmersiveFullscreen = async () => {
      if (Capacitor.isPluginAvailable('StatusBar')) {
        try {
          await StatusBar.setOverlaysWebView({ overlay: true });
        } catch {}
        try {
          await StatusBar.hide();
        } catch {}
      }

      try {
        const androidFullScreen = (window as any).AndroidFullScreen;
        if (typeof androidFullScreen?.immersiveMode === 'function') {
          androidFullScreen.immersiveMode();
        } else if (
          !document.fullscreenElement &&
          typeof document.documentElement.requestFullscreen === 'function'
        ) {
          await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
        }
      } catch {}
    };

    const handleFirstUserGesture = () => {
      void enableImmersiveFullscreen();
    };

    void enableImmersiveFullscreen();
    window.addEventListener('pointerdown', handleFirstUserGesture, { once: true, passive: true });

    const setupResumeListener = async () => {
      if (!Capacitor.isPluginAvailable('App')) return;
      try {
        const handle = await CapacitorApp.addListener('appStateChange', ({ isActive }) => {
          if (isActive) {
            void enableImmersiveFullscreen();
          }
        });
        if (isDisposed) {
          void handle.remove();
        } else {
          appStateHandle = handle;
        }
      } catch {}
    };

    void setupResumeListener();

    return () => {
      isDisposed = true;
      window.removeEventListener('pointerdown', handleFirstUserGesture);
      if (appStateHandle) {
        void appStateHandle.remove();
      }
    };
  }, []);

  // Listener orientamento smartphone
  useEffect(() => {
    const checkOrientation = () => {
      const isLandscape =
        window.innerWidth > window.innerHeight && window.innerHeight <= 600;
      setIsLandscapeMobile(isLandscape);
      if (!isLandscape) {
        setShowLandscapeTopBar(false);
        setShowLandscapeBottomNav(false);
        if (landscapeHideTimerRef.current) {
          window.clearTimeout(landscapeHideTimerRef.current);
          landscapeHideTimerRef.current = null;
        }
      }
    };

    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);

    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  // Auto-hide barre in Landscape mobile
  useEffect(() => {
    if (!isLandscapeMobile) return;
    const scrollEl = scrollContainerRef.current;
    if (!scrollEl) return;

    const resetAutoHideTimer = () => {
      if (landscapeHideTimerRef.current) {
        window.clearTimeout(landscapeHideTimerRef.current);
      }
      landscapeHideTimerRef.current = window.setTimeout(() => {
        setShowLandscapeTopBar(false);
        setShowLandscapeBottomNav(false);
      }, 3500);
    };

    const handleScroll = () => {
      const currentScrollY = scrollEl.scrollTop;
      const maxScrollY = scrollEl.scrollHeight - scrollEl.clientHeight;
      const scrollDiff = currentScrollY - lastScrollYRef.current;

      if (currentScrollY <= 35) {
        setShowLandscapeTopBar(true);
        setShowLandscapeBottomNav(false);
        resetAutoHideTimer();
      } else if (maxScrollY > 0 && currentScrollY >= maxScrollY - 40) {
        setShowLandscapeBottomNav(true);
        setShowLandscapeTopBar(false);
        resetAutoHideTimer();
      } else if (scrollDiff > 8 && currentScrollY > 35) {
        setShowLandscapeTopBar(false);
      } else if (scrollDiff < -8 && currentScrollY < maxScrollY - 40) {
        setShowLandscapeBottomNav(false);
      }

      lastScrollYRef.current = currentScrollY;
    };

    scrollEl.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      scrollEl.removeEventListener('scroll', handleScroll);
      if (landscapeHideTimerRef.current) {
        window.clearTimeout(landscapeHideTimerRef.current);
      }
    };
  }, [isLandscapeMobile]);

  const activeFilterDiameters: number[] = useMemo(() => {
    if (demandFilterDiameters.length > 0) return demandFilterDiameters;
    if (stockFilterDiameters.length > 0) return stockFilterDiameters;
    return [];
  }, [demandFilterDiameters, stockFilterDiameters]);

  const filterRowsByDiameters = (rows: MasterRow[], diameters: number[]): MasterRow[] => {
    if (diameters.length === 0) return rows;
    const allowed = new Set(diameters);
    return rows.filter(r => {
      const d = inputNumber(r.diameter);
      return d !== null && allowed.has(d);
    });
  };

  const handleClearActiveFilter = () => {
    setStockFilterDiameters([]);
    setDemandFilterDiameters([]);
    showToast('Filtro diametri rimosso');
  };

  const handleRequestExportTable = (kind: 'stockDetail' | 'demandDetail') => {
    const isStock = kind === 'stockDetail';
    const filtered = isStock
      ? filterRowsByDiameters(state.stockDetail, stockFilterDiameters)
      : filterRowsByDiameters(state.demandDetail, demandFilterDiameters);

    if (validMasterRows(filtered).length === 0) {
      showToast(`Nessun dato valido in ${isStock ? 'Giacenza' : 'Richiesta'} da esportare`);
      return;
    }
    setExportTableKind(kind);
  };

  const steelSpecificWeight = sanitizeSteelSpecificWeight(
    state.steelSpecificWeight ?? DEFAULT_STEEL_SPECIFIC_WEIGHT
  );

  // Rileva se Giacenza, Richiesta o peso specifico sono stati modificati dopo l'ultima ottimizzazione
  const staleResultsMessage = useMemo(() => {
    const hasResult = !!(state.result && Array.isArray(state.result.patterns));
    const baseSnapshot = state.postOptimizationSnapshot;
    if (!hasResult || !baseSnapshot) return null;

    const currentSnapshot = buildOptimizationDataSnapshot(
      state.stockDetail,
      state.demandDetail,
      steelSpecificWeight
    );

    const stockChanged = currentSnapshot.stock !== baseSnapshot.stock;
    const demandChanged = currentSnapshot.demand !== baseSnapshot.demand;
    const densityChanged =
      currentSnapshot.steelSpecificWeight !== baseSnapshot.steelSpecificWeight;

    if (!stockChanged && !demandChanged && !densityChanged) return null;

    if (stockChanged && demandChanged) {
      return 'I dati di Giacenza e Richiesta sono stati modificati dopo l’ultima ottimizzazione: il piano mostrato si riferisce alla configurazione precedente.';
    }
    if (stockChanged) {
      return 'I dati di Giacenza sono stati modificati dopo l’ultima ottimizzazione: il piano mostrato si riferisce alla configurazione precedente.';
    }
    if (demandChanged) {
      return 'I dati di Richiesta sono stati modificati dopo l’ultima ottimizzazione: il piano mostrato si riferisce alla configurazione precedente.';
    }
    return 'Il peso specifico dell’acciaio è stato modificato dopo l’ultima ottimizzazione: ricalcola il piano per aggiornare i pesi.';
  }, [
    state.result,
    state.postOptimizationSnapshot,
    state.stockDetail,
    state.demandDetail,
    steelSpecificWeight,
  ]);

  const handleConfirmExportTable = (
    kind: 'stockDetail' | 'demandDetail',
    format: TableExportFormat
  ) => {
    const isStock = kind === 'stockDetail';
    const filtered = isStock
      ? filterRowsByDiameters(state.stockDetail, stockFilterDiameters)
      : filterRowsByDiameters(state.demandDetail, demandFilterDiameters);

    void exportMasterTable(
      filtered,
      isStock ? 'giacenza' : 'richiesta',
      format,
      showToast,
      state.projectName,
      steelSpecificWeight
    );
  };

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    if (scrollContainerRef.current) {
      animateScrollTop(scrollContainerRef.current, 0, 360);
    }
  };

  const handleProjectNameChange = (name: string) => {
    setState(prev => ({ ...prev, projectName: name.slice(0, MAX_PROJECT_NAME_LENGTH) }));
  };

  const handleSteelSpecificWeightChange = (value: number) => {
    const safe = sanitizeSteelSpecificWeight(value);
    setState(prev => ({ ...prev, steelSpecificWeight: safe }));
  };

  const handleStockChange = (newStock: MasterRow[]) => {
    setState(prev => ({ ...prev, stockDetail: newStock }));
    if (lastOptimizationSnapshot) {
      setLastOptimizationSnapshot(null);
    }
  };

  const handleDemandChange = (newDemand: MasterRow[]) => {
    setState(prev => ({ ...prev, demandDetail: newDemand }));
    if (lastOptimizationSnapshot) {
      setLastOptimizationSnapshot(null);
    }
  };

  const handleToggleOperationComplete = (opKey: string) => {
    setState(prev => {
      const current = prev.completedOperationKeys || [];
      const exists = current.includes(opKey);
      const next = exists ? current.filter(k => k !== opKey) : [...current, opKey];
      return { ...prev, completedOperationKeys: next };
    });
  };

  const handleResetCompletedOperations = () => {
    setState(prev => ({ ...prev, completedOperationKeys: [] }));
    showToast('Spunte cantiere azzerate');
  };

  const sortRows = (rows: MasterRow[], levels: SortLevel[]): MasterRow[] => {
    return rows
      .map((row, index) => ({ row, index }))
      .sort((a, b) => {
        const qA = inputNumber(a.row.qty);
        const lA = inputNumber(a.row.length);
        const dA = inputNumber(a.row.diameter);
        const readyA =
          validDiameter(dA) &&
          Number.isInteger(qA) &&
          qA! >= 1 &&
          qA! <= 10000 &&
          Number.isInteger(lA) &&
          lA! >= 1 &&
          lA! <= 1200;

        const qB = inputNumber(b.row.qty);
        const lB = inputNumber(b.row.length);
        const dB = inputNumber(b.row.diameter);
        const readyB =
          validDiameter(dB) &&
          Number.isInteger(qB) &&
          qB! >= 1 &&
          qB! <= 10000 &&
          Number.isInteger(lB) &&
          lB! >= 1 &&
          lB! <= 1200;

        if (readyA !== readyB) return readyA ? -1 : 1;
        if (readyA && readyB) {
          for (const level of levels) {
            const av = n(a.row[level.field]);
            const bv = n(b.row[level.field]);
            if (av !== bv) return (av - bv) * (level.direction === 'asc' ? 1 : -1);
          }
        }
        return a.index - b.index;
      })
      .map(x => x.row);
  };

  const handleApplySort = (levels: SortLevel[]) => {
    if (!sortKind) return;
    const currentRows = state[sortKind];
    const sorted = sortRows(currentRows, levels);
    setState(prev => ({ ...prev, [sortKind]: sorted }));
    setLastSortLevels(prev => ({
      ...prev,
      [sortKind]: levels.map(l => ({ ...l })),
    }));
    if (lastOptimizationSnapshot) {
      setLastOptimizationSnapshot(null);
    }
    showToast('Tabella ordinata');
  };

  const handleOptimize = () => {
    try {
      const hasActiveFilter = activeFilterDiameters.length > 0;
      const effectiveDemand = filterRowsByDiameters(state.demandDetail, activeFilterDiameters);
      const effectiveStock = filterRowsByDiameters(state.stockDetail, activeFilterDiameters);

      const hasValidDemand = effectiveDemand.some(
        r => (inputNumber(r.qty) || 0) > 0 && (inputNumber(r.length) || 0) > 0
      );

      if (!hasValidDemand) {
        const filterSummary =
          activeFilterDiameters.length === 1
            ? `Nessun record per il diametro Ø ${activeFilterDiameters[0]} mm presente nella Richiesta.`
            : `Nessun record per i diametri filtrati (${activeFilterDiameters
                .map(d => `Ø ${d}`)
                .join(', ')} mm) presente nella Richiesta.`;
        setOptimizationOutcomeModal({
          title: 'Ottimizzazione non eseguita',
          message: hasActiveFilter
            ? filterSummary
            : 'La Richiesta è vuota: inserisci almeno un pezzo da tagliare.',
        });
        return;
      }

      const res = runOptimization(effectiveStock, effectiveDemand, steelSpecificWeight);
      const normalized = normalizeResultRows(res, null);

      if (!normalized) {
        setOptimizationOutcomeModal({
          title: 'Ottimizzazione non eseguita',
          message: 'Nessun risultato: verifica che i dati di Giacenza e Richiesta siano validi.',
        });
        return;
      }

      setLastOptimizationSnapshot({
        stockDetail: state.stockDetail.map(r => ({ ...r })),
        demandDetail: state.demandDetail.map(r => ({ ...r })),
        result: state.result ? JSON.parse(JSON.stringify(state.result)) : null,
        completedOperationKeys: [...(state.completedOperationKeys || [])],
        postOptimizationSnapshot: state.postOptimizationSnapshot
          ? { ...state.postOptimizationSnapshot }
          : null,
      });

      // Scala automaticamente le barre utilizzate dalla tabella Giacenza
      const remainingStockDetail = state.stockDetail.map(row => ({ ...row }));
      for (const used of normalized.usedByLength) {
        let toDeduct = used.qty;
        for (const row of remainingStockDetail) {
          if (
            inputNumber(row.diameter) === used.diameter &&
            inputNumber(row.length) === used.length
          ) {
            const currentQty = inputNumber(row.qty) || 0;
            if (currentQty <= toDeduct) {
              toDeduct -= currentQty;
              row.qty = '0';
            } else {
              row.qty = String(currentQty - toDeduct);
              toDeduct = 0;
            }
          }
          if (toDeduct <= 0) break;
        }
      }

      const cleanedStock = remainingStockDetail.filter(r => (inputNumber(r.qty) || 0) > 0);
      const finalStock = cleanedStock.length > 0 ? cleanedStock : [blankMaster()];

      // Aggiorna automaticamente la Richiesta per i soli diametri con pezzi non evasi
      let finalDemand = state.demandDetail;
      if (normalized.unmet && normalized.unmet.length > 0) {
        const unmetDiameters = new Set(normalized.unmet.map(x => x.diameter));
        const newUnmetRows: MasterRow[] = normalized.unmet.map(x => ({
          id: newId(),
          diameter: String(x.diameter),
          qty: String(x.remaining),
          length: String(x.length),
        }));
        const retainedDemandRows = state.demandDetail.filter(row => {
          const d = inputNumber(row.diameter);
          return d === null || !unmetDiameters.has(d);
        });
        const finalDemandRows = [...retainedDemandRows, ...newUnmetRows];
        finalDemand = finalDemandRows.length > 0 ? finalDemandRows : [blankMaster()];
      }

      setState(prev => ({
        ...prev,
        stockDetail: finalStock,
        demandDetail: finalDemand,
        result: normalized,
        completedOperationKeys: [],
        postOptimizationSnapshot: buildOptimizationDataSnapshot(
          finalStock,
          finalDemand,
          steelSpecificWeight
        ),
      }));

      setActiveTab('results');

      if (normalized.allFulfilled) {
        setOptimizationOutcomeModal({
          title: 'Ottimizzazione completata',
          message: `Evasi tutti i ${normalized.fulfilledPieces} pezzi su ${normalized.requestedPieces} richiesti.`,
        });
      } else {
        const unmetCount = normalized.requestedPieces - normalized.fulfilledPieces;
        setOptimizationOutcomeModal({
          title: 'Ottimizzazione parziale',
          message: `Evasi ${normalized.fulfilledPieces} pezzi su ${normalized.requestedPieces}. Non evasi ${unmetCount} pezzi a causa di esaurimento della Giacenza.`,
        });
      }
    } catch (e: any) {
      setOptimizationOutcomeModal({
        title: 'Errore ottimizzazione',
        message: e.message || 'Errore durante l’ottimizzazione.',
      });
    }
  };

  const handleUndoOptimization = () => {
    if (!lastOptimizationSnapshot) return;
    setState(prev => ({
      ...prev,
      stockDetail: lastOptimizationSnapshot.stockDetail,
      demandDetail: lastOptimizationSnapshot.demandDetail,
      result: lastOptimizationSnapshot.result,
      completedOperationKeys: lastOptimizationSnapshot.completedOperationKeys,
      postOptimizationSnapshot: lastOptimizationSnapshot.postOptimizationSnapshot ?? null,
    }));
    setLastOptimizationSnapshot(null);
    showToast('Ottimizzazione annullata');
  };

  const handleClearResult = () => {
    setState(prev => ({
      ...prev,
      result: null,
      completedOperationKeys: [],
      postOptimizationSnapshot: null,
    }));
    if (lastOptimizationSnapshot) {
      setLastOptimizationSnapshot(null);
    }
    showToast('Piano di taglio azzerato');
  };

  const handleUpdateDemand = () => {
    const r = state.result;
    if (!r || r.unmet.length === 0) return;

    const unmetDiameters = new Set(r.unmet.map(x => x.diameter));
    const newUnmetRows: MasterRow[] = r.unmet.map(x => ({
      id: newId(),
      diameter: String(x.diameter),
      qty: String(x.remaining),
      length: String(x.length),
    }));
    const retainedDemandRows = state.demandDetail.filter(row => {
      const d = inputNumber(row.diameter);
      return d === null || !unmetDiameters.has(d);
    });
    const finalDemandRows = [...retainedDemandRows, ...newUnmetRows];
    const cleanedDemand = finalDemandRows.length > 0 ? finalDemandRows : [blankMaster()];

    setState(prev => ({
      ...prev,
      demandDetail: cleanedDemand,
      result: prev.result ? { ...prev.result, unmet: [] } : null,
      postOptimizationSnapshot: prev.result
        ? buildOptimizationDataSnapshot(prev.stockDetail, cleanedDemand, steelSpecificWeight)
        : null,
    }));
    if (lastOptimizationSnapshot) {
      setLastOptimizationSnapshot(null);
    }

    showToast('Richiesta aggiornata');
  };

  const handleUpdateStock = (selectedItems: SelectedStockItem[]) => {
    if (!state.result || selectedItems.length === 0) return;

    const newStock = state.stockDetail.map(r => ({ ...r }));

    for (const item of selectedItems) {
      const existing = newStock.find(
        r =>
          inputNumber(r.diameter) === item.diameter &&
          inputNumber(r.length) === item.length &&
          (inputNumber(r.qty) || 0) > 0
      );

      if (existing) {
        const curQ = inputNumber(existing.qty) || 0;
        existing.qty = String(curQ + item.qty);
      } else {
        const blankIdx = newStock.findIndex(
          r => !r.diameter.trim() && !r.qty.trim() && !r.length.trim()
        );
        if (blankIdx >= 0) {
          newStock[blankIdx] = {
            id: newStock[blankIdx].id,
            diameter: String(item.diameter),
            qty: String(item.qty),
            length: String(item.length),
          };
        } else {
          newStock.push({
            id: newId(),
            diameter: String(item.diameter),
            qty: String(item.qty),
            length: String(item.length),
          });
        }
      }
    }

    const remainingSelectedIndices = new Set(
      selectedItems.filter(s => s.source === 'remaining').map(s => s.sourceIndex)
    );
    const scrapSelectedIndices = new Set(
      selectedItems.filter(s => s.source === 'scrap').map(s => s.sourceIndex)
    );

    const updatedRemaining = state.result.remainingStock.filter(
      (_, idx) => !remainingSelectedIndices.has(idx)
    );
    const updatedScraps = state.result.scraps.filter(
      (_, idx) => !scrapSelectedIndices.has(idx)
    );

    setState(prev => ({
      ...prev,
      stockDetail: newStock,
      result: prev.result
        ? {
            ...prev.result,
            remainingStock: updatedRemaining,
            scraps: updatedScraps,
          }
        : null,
      postOptimizationSnapshot: prev.result
        ? buildOptimizationDataSnapshot(newStock, prev.demandDetail, steelSpecificWeight)
        : null,
    }));
    if (lastOptimizationSnapshot) {
      setLastOptimizationSnapshot(null);
    }

    showToast('Giacenza aggiornata');
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const d = JSON.parse(text);
      if (
        !d ||
        typeof d !== 'object' ||
        (!Array.isArray(d.stockDetail) && !Array.isArray(d.demandDetail) && !Array.isArray(d.quickStock))
      ) {
        throw new Error('Formato file non riconosciuto: selezionare un file JSON dell’applicazione.');
      }
      const newState = normalizeNewState(d);
      setPendingJsonImport(newState);
    } catch {
      showToast('Errore caricamento file JSON');
    }
  };

  const handleConfirmJsonImport = () => {
    if (!pendingJsonImport) return;
    setState(pendingJsonImport);
    if (lastOptimizationSnapshot) {
      setLastOptimizationSnapshot(null);
    }
    showToast('Backup caricato');
    setPendingJsonImport(null);
  };

  const handleImportXls = async (file: File, kind: 'stockDetail' | 'demandDetail') => {
    const label = kind === 'stockDetail' ? 'Giacenza' : 'Richiesta';
    try {
      const imported = await parseMasterXls(file);
      const hasExistingData = state[kind].some(r => !isBlankMaster(r));
      if (!hasExistingData) {
        setState(prev => ({ ...prev, [kind]: imported }));
        if (lastOptimizationSnapshot) {
          setLastOptimizationSnapshot(null);
        }
        showToast(`${label} importata (${imported.length} record)`);
        return;
      }
      setPendingXlsImport({ kind, rows: imported, label });
    } catch (e: any) {
      setImportErrorModal({
        title: 'Errore importazione file Excel',
        message: e.message || 'Formato del file Excel non valido o dati non corretti.',
      });
    }
  };

  const handleConfirmXlsImport = (mode: 'replace' | 'merge') => {
    if (!pendingXlsImport) return;
    const { kind, rows: importedRows, label } = pendingXlsImport;

    if (mode === 'replace') {
      setState(prev => ({ ...prev, [kind]: importedRows }));
      if (lastOptimizationSnapshot) {
        setLastOptimizationSnapshot(null);
      }
      showToast(`${label} sostituita (${importedRows.length} record)`);
      setPendingXlsImport(null);
      return;
    }

    // Modalità Integra: aggiunge i record nuovi e somma le quantità di quelli con uguale Ø e lunghezza
    setState(prev => {
      const merged = prev[kind].filter(r => !isBlankMaster(r)).map(r => ({ ...r }));
      for (const incoming of importedRows) {
        const incD = inputNumber(incoming.diameter);
        const incL = inputNumber(incoming.length);
        const incQ = inputNumber(incoming.qty) || 0;
        if (!validDiameter(incD) || !incL || incQ <= 0) continue;

        const existing = merged.find(
          r =>
            inputNumber(r.diameter) === incD &&
            inputNumber(r.length) === incL &&
            (inputNumber(r.qty) || 0) > 0
        );
        if (existing) {
          const nextQty = (inputNumber(existing.qty) || 0) + incQ;
          existing.qty = String(Math.min(10000, nextQty));
        } else {
          merged.push({ ...incoming, id: newId() });
        }
      }
      return {
        ...prev,
        [kind]: merged.length > 0 ? merged : [blankMaster()],
      };
    });

    if (lastOptimizationSnapshot) {
      setLastOptimizationSnapshot(null);
    }
    showToast(`${label} integrata`);
    setPendingXlsImport(null);
  };

  const handleExitApp = async () => {
    saveState(state);
    setShowExitModal(false);
    if (Capacitor.isNativePlatform()) {
      try {
        await CapacitorApp.exitApp();
        return;
      } catch {}
    }
    if (typeof (navigator as any).app?.exitApp === 'function') {
      (navigator as any).app.exitApp();
      return;
    }
    window.close();
  };

  return (
    <div className="app-layout-wrapper h-svh overflow-hidden flex flex-col">
      <TopBar
        className={
          isLandscapeMobile
            ? showLandscapeTopBar
              ? 'landscape-visible'
              : 'landscape-hidden'
            : ''
        }
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onImportJson={handleImportJson}
        onSave={() => saveCurrentFile(state, showToast)}
        onSaveAs={() => saveAsAppFile(state, showToast)}
        onRequestExit={() => setShowExitModal(true)}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        projectName={state.projectName || ''}
        onChangeProjectName={handleProjectNameChange}
        steelSpecificWeight={steelSpecificWeight}
        onChangeSteelSpecificWeight={handleSteelSpecificWeightChange}
        hasStaleResults={staleResultsMessage !== null}
      />

      <div
        ref={scrollContainerRef}
        className="app-scroll-area overflow-y-auto"
        style={keyboardHeight > 0 ? { paddingBottom: `${keyboardHeight}px` } : undefined}
      >
        <div className="shell">
          <main>
            {activeTab === 'stock' && (
              <MasterTable
                kind="stockDetail"
                title="Giacenza"
                subtitle={
                  <>
                    Gestisci la Giacenza delle barre disponibili in magazzino.
                    <br />
                    Puoi importare dati da Excel (integrandoli o sostituendoli a quelli esistenti) o esportare i dati relativi ai diametri filtrati.
                  </>
                }
                rows={state.stockDetail}
                onChangeRows={handleStockChange}
                onOpenSort={() => setSortKind('stockDetail')}
                onImportXls={f => handleImportXls(f, 'stockDetail')}
                onExportXls={() => handleRequestExportTable('stockDetail')}
                onToast={showToast}
                selectedDiameters={stockFilterDiameters}
                onSelectDiameters={setStockFilterDiameters}
                steelSpecificWeight={steelSpecificWeight}
              />
            )}

            {activeTab === 'demand' && (
              <MasterTable
                kind="demandDetail"
                title="Richiesta"
                subtitle="Gestisci la distinta dei tagli richiesti."
                rows={state.demandDetail}
                onChangeRows={handleDemandChange}
                onOpenSort={() => setSortKind('demandDetail')}
                onImportXls={f => handleImportXls(f, 'demandDetail')}
                onExportXls={() => handleRequestExportTable('demandDetail')}
                onToast={showToast}
                selectedDiameters={demandFilterDiameters}
                onSelectDiameters={setDemandFilterDiameters}
                steelSpecificWeight={steelSpecificWeight}
              />
            )}

            {activeTab === 'split' && (
              <div className="split-view-container">
                <div className="split-view-banner">
                  <div className="split-banner-info">
                    <h3>Vista Affiancata · Giacenza &amp; Richiesta</h3>
                    <p>
                      Confronta scorte e distinta in parallelo ed esegui il piano di taglio in un click.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => setConfirmOptimizeModalOpen(true)}
                  >
                    <OfficePlayOptimizeIcon size={15} />
                    <span>
                      {activeFilterDiameters.length === 1
                        ? `Ottimizza Ø ${activeFilterDiameters[0]} mm`
                        : activeFilterDiameters.length > 1
                        ? `Ottimizza ${activeFilterDiameters.length} Ø`
                        : 'Esegui ottimizzazione'}
                    </span>
                  </button>
                </div>

                <div className="split-view-grid">
                  <div className="split-column">
                    <MasterTable
                      kind="stockDetail"
                      title="Giacenza"
                      subtitle={
                        <>
                          Gestisci la Giacenza delle barre disponibili in magazzino.
                          <br />
                          Puoi importare dati da Excel (integrandoli o sostituendoli a quelli esistenti) o esportare i dati relativi ai diametri filtrati.
                        </>
                      }
                      rows={state.stockDetail}
                      onChangeRows={handleStockChange}
                      onOpenSort={() => setSortKind('stockDetail')}
                      onImportXls={f => handleImportXls(f, 'stockDetail')}
                      onExportXls={() => handleRequestExportTable('stockDetail')}
                      onToast={showToast}
                      selectedDiameters={stockFilterDiameters}
                      onSelectDiameters={setStockFilterDiameters}
                      steelSpecificWeight={steelSpecificWeight}
                    />
                  </div>
                  <div className="split-column">
                    <MasterTable
                      kind="demandDetail"
                      title="Richiesta"
                      subtitle="Gestisci la distinta dei tagli richiesti."
                      rows={state.demandDetail}
                      onChangeRows={handleDemandChange}
                      onOpenSort={() => setSortKind('demandDetail')}
                      onImportXls={f => handleImportXls(f, 'demandDetail')}
                      onExportXls={() => handleRequestExportTable('demandDetail')}
                      onToast={showToast}
                      selectedDiameters={demandFilterDiameters}
                      onSelectDiameters={setDemandFilterDiameters}
                      steelSpecificWeight={steelSpecificWeight}
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'results' && (
              <ResultsView
                result={state.result}
                projectName={state.projectName}
                steelSpecificWeight={steelSpecificWeight}
                activeFilterDiameters={activeFilterDiameters}
                onClearActiveFilter={handleClearActiveFilter}
                completedOperationKeys={state.completedOperationKeys || []}
                onToggleOperationComplete={handleToggleOperationComplete}
                onResetCompletedOperations={handleResetCompletedOperations}
                onOptimize={() => setConfirmOptimizeModalOpen(true)}
                onUndoOptimize={handleUndoOptimization}
                canUndoOptimize={lastOptimizationSnapshot !== null}
                staleResultsMessage={staleResultsMessage}
                onClearResult={handleClearResult}
                onExportPlan={() =>
                  exportPlanXls(state.result, showToast, state.projectName, steelSpecificWeight)
                }
                onUpdateDemand={handleUpdateDemand}
                onUpdateStock={handleUpdateStock}
                onToast={showToast}
              />
            )}

            {activeTab === 'help' && <HelpView />}
          </main>

          <footer className="footer-note">
            {APP_NAME} · {APP_VERSION_LABEL} · Dati salvati localmente · PC &amp; Smartphone
          </footer>
        </div>
      </div>

      <ScrollToTop scrollContainerRef={scrollContainerRef} />

      <BottomNav
        className={
          isLandscapeMobile
            ? showLandscapeBottomNav
              ? 'landscape-visible'
              : 'landscape-hidden'
            : ''
        }
        activeTab={activeTab}
        onTabChange={handleTabChange}
        hasStaleResults={staleResultsMessage !== null}
      />

      <SortDialog
        isOpen={sortKind !== null}
        kind={sortKind || 'stockDetail'}
        currentLevels={sortKind ? lastSortLevels[sortKind] : null}
        onClose={() => setSortKind(null)}
        onApplySort={handleApplySort}
      />

      {exportTableKind && (
        <ExportTableModal
          isOpen={true}
          kind={exportTableKind}
          onClose={() => setExportTableKind(null)}
          onExport={format => handleConfirmExportTable(exportTableKind, format)}
        />
      )}

      {pendingXlsImport && (
        <div
          className="in-app-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="xls-import-modal-title"
        >
          <div className="in-app-modal xls-import-modal-card" onClick={e => e.stopPropagation()}>
            <div className="in-app-modal-head sort-dialog-head">
              <div className="modal-title-with-icon">
                <OfficeExcelImportIcon size={20} />
                <h3 id="xls-import-modal-title">Importa {pendingXlsImport.label} da Excel</h3>
              </div>
              <button
                type="button"
                className="in-app-modal-close"
                onClick={() => setPendingXlsImport(null)}
                aria-label="Chiudi finestra importazione Excel"
              >
                ×
              </button>
            </div>
            <div className="in-app-modal-body">
              <p className="xls-import-summary">
                Trovati <strong>{pendingXlsImport.rows.length}</strong>{' '}
                {pendingXlsImport.rows.length === 1 ? 'record valido' : 'record validi'} nel file
                selezionato. Come vuoi procedere?
              </p>
              <div className="xls-import-options">
                <button
                  type="button"
                  className="xls-import-option-btn is-merge"
                  onClick={() => handleConfirmXlsImport('merge')}
                >
                  <strong>Integra con i dati attuali</strong>
                  <span>
                    Aggiunge i nuovi record e somma le quantità di quelli con uguale Ø e lunghezza.
                  </span>
                </button>
                <button
                  type="button"
                  className="xls-import-option-btn is-replace"
                  onClick={() => handleConfirmXlsImport('replace')}
                >
                  <strong>Sostituisci la tabella corrente</strong>
                  <span>Elimina le righe attuali e importa solo i dati del file Excel.</span>
                </button>
              </div>
            </div>
            <div className="in-app-modal-actions">
              <button
                type="button"
                className="btn neutral modal-btn-half"
                onClick={() => setPendingXlsImport(null)}
              >
                Annulla
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={pendingJsonImport !== null}
        title="Carica backup"
        message="I dati attuali stanno per essere sostituiti. Continuare?"
        confirmText="Carica"
        cancelText="Annulla"
        headerTone="blue"
        showCancel={true}
        showCloseButton={false}
        closeOnBackdrop={false}
        onConfirm={handleConfirmJsonImport}
        onCancel={() => setPendingJsonImport(null)}
      />

      <ConfirmModal
        isOpen={importErrorModal !== null}
        title={importErrorModal?.title || 'Errore importazione file Excel'}
        message={importErrorModal?.message || ''}
        confirmText="OK"
        showCancel={false}
        showCloseButton={false}
        onConfirm={() => setImportErrorModal(null)}
      />

      <ConfirmModal
        isOpen={confirmOptimizeModalOpen}
        title="Conferma ottimizzazione"
        message={
          activeFilterDiameters.length === 1
            ? `Verrà eseguito il piano di taglio solo per il diametro Ø ${activeFilterDiameters[0]} mm e le barre utilizzate saranno scalate dalla Giacenza. Continuare?`
            : activeFilterDiameters.length > 1
            ? `Verrà eseguito il piano di taglio per i diametri filtrati (${activeFilterDiameters
                .map(d => `Ø ${d}`)
                .join(', ')} mm) e le barre utilizzate saranno scalate dalla Giacenza. Continuare?`
            : 'Verrà generato il nuovo piano di taglio e le barre utilizzate saranno scalate automaticamente dalla Giacenza. Continuare?'
        }
        confirmText="Esegui"
        cancelText="Annulla"
        headerTone="blue"
        showCancel={true}
        showCloseButton={false}
        closeOnBackdrop={false}
        onConfirm={() => {
          setConfirmOptimizeModalOpen(false);
          handleOptimize();
        }}
        onCancel={() => setConfirmOptimizeModalOpen(false)}
      />

      <ConfirmModal
        isOpen={optimizationOutcomeModal !== null}
        title={optimizationOutcomeModal?.title || 'Esito Ottimizzazione'}
        message={optimizationOutcomeModal?.message || ''}
        confirmText="OK"
        headerTone="blue"
        showCancel={false}
        showCloseButton={false}
        onConfirm={() => setOptimizationOutcomeModal(null)}
      />

      <ExitConfirmModal
        isOpen={showExitModal}
        onCancel={() => setShowExitModal(false)}
        onConfirm={handleExitApp}
      />

      <Toast message={toastMessage} onDismiss={dismissToast} />

      {showSplash && <SplashScreen onFinish={handleSplashFinish} />}
    </div>
  );
};

export default App;
