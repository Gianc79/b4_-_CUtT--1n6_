import React, { useState, useEffect, useRef } from 'react';
import { AppState, MasterRow, SortLevel } from './types';
import {
  blankMaster,
  inputNumber,
  n,
  newId,
  validDiameter,
} from './utils/math';
import { normalizeResultRows, runOptimization } from './utils/optimizer';
import {
  loadState,
  normalizeNewState,
  saveAsAppFile,
  saveCurrentFile,
  saveState,
} from './utils/storage';
import { exportMasterXls, exportPlanXls, parseMasterXls } from './utils/excel';
import { TabType, TopBar } from './components/TopBar';
import { BottomNav } from './components/BottomNav';
import { MasterTable } from './components/MasterTable';
import { ResultsView, SelectedStockItem } from './components/ResultsView';
import { HelpView } from './components/HelpView';
import { SortDialog } from './components/SortDialog';
import { Toast } from './components/Toast';
import { ScrollToTop } from './components/ScrollToTop';
import { Capacitor, PluginListenerHandle } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { StatusBar } from '@capacitor/status-bar';
import { ConfirmModal } from './components/ConfirmModal';
import { ExitConfirmModal } from './components/ExitConfirmModal';
import { OfficePlayOptimizeIcon } from './components/OfficeIcons';
import { animateScrollTop, useKeyboardScroll } from './hooks/useKeyboardScroll';

export const App: React.FC = () => {
  const [state, setState] = useState<AppState>(() => loadState());
  // 4) Schermata principale dell'app è "Giacenza"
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
  } | null>(null);
  const [sortKind, setSortKind] = useState<'stockDetail' | 'demandDetail' | null>(null);
  const [showExitModal, setShowExitModal] = useState<boolean>(false);
  // Conservazione persistente dei filtri diametri tra le sessioni e durante l'ottimizzazione
  const [stockFilterDiameter, setStockFilterDiameter] = useState<number | 'all'>('all');
  const [demandFilterDiameter, setDemandFilterDiameter] = useState<number | 'all'>('all');

  // Modalità smartphone orizzontale (Landscape mobile): nascondi le 2 barre con comparsa a scroll
  const [isLandscapeMobile, setIsLandscapeMobile] = useState<boolean>(false);
  const [showLandscapeTopBar, setShowLandscapeTopBar] = useState<boolean>(false);
  const [showLandscapeBottomNav, setShowLandscapeBottomNav] = useState<boolean>(false);
  const landscapeHideTimerRef = useRef<number | null>(null);
  const lastScrollYRef = useRef<number>(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const { keyboardHeight } = useKeyboardScroll(scrollContainerRef);

  const toastTimerRef = useRef<number | null>(null);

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
    }, 4000);
  };

  useEffect(() => {
    saveState(state);
  }, [state]);

  // Modalità schermo intero immersiva su piattaforma nativa Capacitor (Android)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let isDisposed = false;
    let appStateHandle: PluginListenerHandle | null = null;

    const enableImmersiveFullscreen = async () => {
      if (Capacitor.isPluginAvailable('StatusBar')) {
        try {
          await StatusBar.setOverlaysWebView({ overlay: true });
        } catch {
          // Ignora se non supportato
        }
        try {
          await StatusBar.hide();
        } catch {
          // Ignora se non supportato
        }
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
      } catch {
        // Su alcuni WebView requestFullscreen richiede un gesto utente
      }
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
      } catch {
        // Ignora errori listener
      }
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

  // Gestione scorrimento e ricomparsa/scomparsa automatica/manuale in Landscape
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

      // Utente scrolla in cima (entro 35px dalla vetta)
      if (currentScrollY <= 35) {
        setShowLandscapeTopBar(true);
        setShowLandscapeBottomNav(false);
        resetAutoHideTimer();
      }
      // Utente scrolla al fondo (entro 40px dalla fine)
      else if (maxScrollY > 0 && currentScrollY >= maxScrollY - 40) {
        setShowLandscapeBottomNav(true);
        setShowLandscapeTopBar(false);
        resetAutoHideTimer();
      }
      // Scomparsa manuale: scrollando verso l'interno della pagina
      else if (scrollDiff > 8 && currentScrollY > 35) {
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

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    if (scrollContainerRef.current) {
      animateScrollTop(scrollContainerRef.current, 0, 420);
    }
  };

  // Modifica righe Giacenza e Richiesta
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

  // Ordinamento multi-livello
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
    if (lastOptimizationSnapshot) {
      setLastOptimizationSnapshot(null);
    }
    showToast('Tabella ordinata');
  };

  // 12) Ottimizzazione con filtro diametri attivo e scarico automatico delle barre utilizzate dalla Giacenza
  const handleOptimize = () => {
    try {
      // Determina se è applicato un filtro diametri attivo
      const activeFilterDia =
        demandFilterDiameter !== 'all'
          ? demandFilterDiameter
          : stockFilterDiameter !== 'all'
          ? stockFilterDiameter
          : 'all';

      const effectiveDemand =
        activeFilterDia !== 'all'
          ? state.demandDetail.filter(r => inputNumber(r.diameter) === activeFilterDia)
          : state.demandDetail;

      const effectiveStock =
        activeFilterDia !== 'all'
          ? state.stockDetail.filter(r => inputNumber(r.diameter) === activeFilterDia)
          : state.stockDetail;

      // Verifica presenza di record validi nella richiesta da ottimizzare
      const hasValidDemand = effectiveDemand.some(
        r => (inputNumber(r.qty) || 0) > 0 && (inputNumber(r.length) || 0) > 0
      );

      if (!hasValidDemand) {
        setOptimizationOutcomeModal({
          title: 'Ottimizzazione non eseguita',
          message:
            activeFilterDia !== 'all'
              ? `Nessun record per il diametro Ø ${activeFilterDia} mm presente nella Richiesta.`
              : 'La Richiesta è vuota: inserisci almeno un pezzo da tagliare.',
        });
        return;
      }

      const res = runOptimization(effectiveStock, effectiveDemand);
      const normalized = normalizeResultRows(res, null);

      if (!normalized) {
        setOptimizationOutcomeModal({
          title: 'Ottimizzazione non eseguita',
          message: 'Nessun risultato: verifica che i dati di Giacenza e Richiesta siano validi.',
        });
        return;
      }

      // Salva snapshot prima di scalare la giacenza per consentire l'annullamento dell'ultima ottimizzazione
      setLastOptimizationSnapshot({
        stockDetail: state.stockDetail.map(r => ({ ...r })),
        demandDetail: state.demandDetail.map(r => ({ ...r })),
        result: state.result ? JSON.parse(JSON.stringify(state.result)) : null,
      });

      // Scala automaticamente le barre utilizzate dalla tabella Giacenza (solo per i diametri ottimizzati)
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

      // Rimuove le righe con quantità 0
      const cleanedStock = remainingStockDetail.filter(r => (inputNumber(r.qty) || 0) > 0);
      const finalStock = cleanedStock.length > 0 ? cleanedStock : [blankMaster()];

      // Aggiornamento automatico della distinta Richiesta per i soli diametri presenti in Richiesta Non Evasa (v. 1.41)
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
      }));

      // I filtri di Giacenza e Richiesta rimangono esattamente com'erano
      setActiveTab('results');

      // Finestra esito con pulsante OK e senza "x" di chiusura (v. 1.40)
      if (normalized.allFulfilled) {
        setOptimizationOutcomeModal({
          title: 'Ottimizzazione completata',
          message: `Ottimizzazione completata: evasi tutti i ${normalized.fulfilledPieces} pezzi su ${normalized.requestedPieces} richiesti.`,
        });
      } else {
        const unmetCount = normalized.requestedPieces - normalized.fulfilledPieces;
        setOptimizationOutcomeModal({
          title: 'Ottimizzazione parziale',
          message: `Ottimizzazione parziale: evasi ${normalized.fulfilledPieces} pezzi su ${normalized.requestedPieces}. Non evasi ${unmetCount} pezzi a causa di esaurimento della giacenza.`,
        });
      }
    } catch (e: any) {
      setOptimizationOutcomeModal({
        title: 'Errore ottimizzazione',
        message: e.message || 'Errore durante l’ottimizzazione.',
      });
    }
  };

  // Annulla l'ultima Ottimizzazione eseguita e ripristina la situazione precedente
  const handleUndoOptimization = () => {
    if (!lastOptimizationSnapshot) return;
    setState(prev => ({
      ...prev,
      stockDetail: lastOptimizationSnapshot.stockDetail,
      demandDetail: lastOptimizationSnapshot.demandDetail,
      result: lastOptimizationSnapshot.result,
    }));
    setLastOptimizationSnapshot(null);
    showToast('Ottimizzazione annullata');
  };

  // 12) Aggiorna Richiesta: sostituisce SOLO i records dei diametri presenti in Richiesta Non Evasa
  const handleUpdateDemand = () => {
    const r = state.result;
    if (!r || r.unmet.length === 0) return;

    // Insieme dei diametri che compaiono nei tagli non evasi
    const unmetDiameters = new Set(r.unmet.map(x => x.diameter));

    // Nuove righe per i soli tagli non evasi
    const newUnmetRows: MasterRow[] = r.unmet.map(x => ({
      id: newId(),
      diameter: String(x.diameter),
      qty: String(x.remaining),
      length: String(x.length),
    }));

    // Mantieni tutti i record della Richiesta attuale i cui diametri NON sono presenti nella Richiesta Non Evasa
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
    }));
    if (lastOptimizationSnapshot) {
      setLastOptimizationSnapshot(null);
    }

    showToast('Richiesta aggiornata');
  };

  // 12) Aggiorna Giacenza: i pezzi selezionati integrano la Giacenza (sommando o aggiungendo)
  const handleUpdateStock = (selectedItems: SelectedStockItem[]) => {
    if (!state.result || selectedItems.length === 0) return;

    const newStock = [...state.stockDetail];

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
        // Cerca eventuale riga vuota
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

    // Rimuove i pezzi selezionati dalle liste remainingStock e scraps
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
    }));
    if (lastOptimizationSnapshot) {
      setLastOptimizationSnapshot(null);
    }

    showToast('Giacenza aggiornata');
  };

  // JSON Import (richiede conferma prima di caricare i nuovi dati se valido v. 1.43)
  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const d = JSON.parse(text);
      if (
        !d ||
        typeof d !== 'object' ||
        (!Array.isArray(d.stockDetail) && !Array.isArray(d.demandDetail) && !Array.isArray(d.quickStock))
      ) {
        throw new Error('Formato file non riconosciuto: selezionare un file dati JSON dell’applicazione.');
      }
      const newState = normalizeNewState(d);
      setPendingJsonImport(newState);
    } catch (_e: any) {
      showToast('Errore caricamento file');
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

  const handleCancelJsonImport = () => {
    setPendingJsonImport(null);
  };

  // XLS Import (in caso di successo finestra di conferma sostituzione v. 1.42, in caso di errore finestra modale con OK)
  const handleImportXls = async (file: File, kind: 'stockDetail' | 'demandDetail') => {
    const label = kind === 'stockDetail' ? 'Giacenza' : 'Richiesta';
    try {
      const imported = await parseMasterXls(file);
      setPendingXlsImport({ kind, rows: imported, label });
    } catch (e: any) {
      setImportErrorModal({
        title: 'Errore importazione file Excel',
        message: e.message || 'Formato del file Excel non valido o dati non corretti.',
      });
    }
  };

  const handleConfirmXlsImport = () => {
    if (!pendingXlsImport) return;
    const { kind, rows, label } = pendingXlsImport;
    setState(prev => ({ ...prev, [kind]: rows }));
    if (lastOptimizationSnapshot) {
      setLastOptimizationSnapshot(null);
    }
    showToast(`${label} importata`);
    setPendingXlsImport(null);
  };

  const handleCancelXlsImport = () => {
    setPendingXlsImport(null);
  };

  const handleExitApp = async () => {
    saveState(state);
    setShowExitModal(false);
    if (Capacitor.isNativePlatform()) {
      try {
        await CapacitorApp.exitApp();
        return;
      } catch {
        // Fallback browser/legacy
      }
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
      />

      <div
        ref={scrollContainerRef}
        className="app-scroll-area overflow-y-auto"
        style={keyboardHeight > 0 ? { paddingBottom: `${keyboardHeight}px` } : undefined}
      >
        <div className="shell app-shell-content">
          <main>
          {activeTab === 'stock' && (
            <MasterTable
              kind="stockDetail"
              title="Giacenza"
              subtitle={
                <>
                  Gestisci la Giacenza delle barre.
                  <br />
                  E&apos; possibile importare una Giacenza da un file Excel o esportare quella attuale.
                </>
              }
              rows={state.stockDetail}
              onChangeRows={handleStockChange}
              onOpenSort={() => setSortKind('stockDetail')}
              onImportXls={f => handleImportXls(f, 'stockDetail')}
              onExportXls={() => exportMasterXls(state.stockDetail, 'giacenza', showToast)}
              onToast={showToast}
              selectedDiameter={stockFilterDiameter}
              onSelectDiameter={setStockFilterDiameter}
            />
          )}

          {activeTab === 'demand' && (
            <MasterTable
              kind="demandDetail"
              title="Richiesta"
              subtitle={
                <>
                  Gestisci la Richiesta/Distinta barre.
                  <br />
                  E&apos; possibile importare una Richiesta da un file Excel o esportare quella attuale.
                </>
              }
              rows={state.demandDetail}
              onChangeRows={handleDemandChange}
              onOpenSort={() => setSortKind('demandDetail')}
              onImportXls={f => handleImportXls(f, 'demandDetail')}
              onExportXls={() => exportMasterXls(state.demandDetail, 'richiesta', showToast)}
              onToast={showToast}
              selectedDiameter={demandFilterDiameter}
              onSelectDiameter={setDemandFilterDiameter}
            />
          )}

          {/* Desktop Split View: Side-by-Side Giacenza & Richiesta */}
          {activeTab === 'split' && (
            <div className="split-view-container">
              <div className="split-view-banner">
                <div className="split-banner-info">
                  <h3>Vista Affiancata: Giacenza &amp; Richiesta</h3>
                  <p>
                    Confronta e modifica scorte e distinta di taglio in un unico colpo d'occhio.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn primary split-optimize-cta"
                  onClick={handleOptimize}
                >
                  <OfficePlayOptimizeIcon size={18} />
                  <span>Esegui ottimizzazione</span>
                </button>
              </div>

              <div className="split-view-grid">
                <div className="split-column">
                  <MasterTable
                    kind="stockDetail"
                    title="Giacenza"
                    subtitle={
                      <>
                        Gestisci la Giacenza delle barre.
                        <br />
                        E&apos; possibile importare una Giacenza da un file Excel o esportare quella attuale.
                      </>
                    }
                    rows={state.stockDetail}
                    onChangeRows={handleStockChange}
                    onOpenSort={() => setSortKind('stockDetail')}
                    onImportXls={f => handleImportXls(f, 'stockDetail')}
                    onExportXls={() => exportMasterXls(state.stockDetail, 'giacenza', showToast)}
                    onToast={showToast}
                    selectedDiameter={stockFilterDiameter}
                    onSelectDiameter={setStockFilterDiameter}
                  />
                </div>
                <div className="split-column">
                  <MasterTable
                    kind="demandDetail"
                    title="Richiesta"
                    subtitle={
                      <>
                        Gestisci la Richiesta/Distinta barre.
                        <br />
                        E&apos; possibile importare una Richiesta da un file Excel o esportare quella attuale.
                      </>
                    }
                    rows={state.demandDetail}
                    onChangeRows={handleDemandChange}
                    onOpenSort={() => setSortKind('demandDetail')}
                    onImportXls={f => handleImportXls(f, 'demandDetail')}
                    onExportXls={() => exportMasterXls(state.demandDetail, 'richiesta', showToast)}
                    onToast={showToast}
                    selectedDiameter={demandFilterDiameter}
                    onSelectDiameter={setDemandFilterDiameter}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'results' && (
            <ResultsView
              result={state.result}
              onOptimize={handleOptimize}
              onUndoOptimize={handleUndoOptimization}
              canUndoOptimize={lastOptimizationSnapshot !== null}
              onExportPlan={() => exportPlanXls(state.result, showToast)}
              onUpdateDemand={handleUpdateDemand}
              onUpdateStock={handleUpdateStock}
              onToast={showToast}
            />
          )}

          {activeTab === 'help' && <HelpView />}
        </main>

        {/* Frase in fondo alla pagina aggiornata v. 1.47 */}
        <div className="footer-note">
          TAGLIO BARRE C.A. · v. 1.47 · Dati memorizzati localmente nel browser · Progettato per PC e smartphone
        </div>
        </div>
      </div>

      {/* 5) Freccina flottante "torna in alto" (SpesaSuMisura style) */}
      <ScrollToTop scrollContainerRef={scrollContainerRef} />

      {/* 1) Barra inferiore flottante con sfondo blu e icone ingrandite senza badge */}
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
      />

      {/* Finestra Ordina */}
      <SortDialog
        isOpen={sortKind !== null}
        kind={sortKind || 'stockDetail'}
        onClose={() => setSortKind(null)}
        onApplySort={handleApplySort}
      />

      {/* Finestra conferma sostituzione dati importazione file Excel (v. 1.42) */}
      <ConfirmModal
        isOpen={pendingXlsImport !== null}
        title="Importa da Excel"
        message="I dati attuali stanno per essere sostituiti. Continuare?"
        confirmText="OK"
        cancelText="Annulla"
        showCancel={true}
        showCloseButton={false}
        closeOnBackdrop={false}
        onConfirm={handleConfirmXlsImport}
        onCancel={handleCancelXlsImport}
      />

      {/* Finestra conferma sostituzione dati caricamento file JSON di backup (v. 1.43) */}
      <ConfirmModal
        isOpen={pendingJsonImport !== null}
        title="Carica backup"
        message="I dati attuali stanno per essere sostituiti. Continuare?"
        confirmText="OK"
        cancelText="Annulla"
        showCancel={true}
        showCloseButton={false}
        closeOnBackdrop={false}
        onConfirm={handleConfirmJsonImport}
        onCancel={handleCancelJsonImport}
      />

      {/* Finestra di errore importazione file Excel con titolo, messaggio e tasto OK (v. 1.40) */}
      <ConfirmModal
        isOpen={importErrorModal !== null}
        title={importErrorModal?.title || 'Errore importazione file Excel'}
        message={importErrorModal?.message || ''}
        confirmText="OK"
        showCancel={false}
        showCloseButton={false}
        onConfirm={() => setImportErrorModal(null)}
      />

      {/* Finestra esito Ottimizzazione con pulsante OK e senza "x" di chiusura (v. 1.40) */}
      <ConfirmModal
        isOpen={optimizationOutcomeModal !== null}
        title={optimizationOutcomeModal?.title || 'Esito Ottimizzazione'}
        message={optimizationOutcomeModal?.message || ''}
        confirmText="OK"
        showCancel={false}
        showCloseButton={false}
        onConfirm={() => setOptimizationOutcomeModal(null)}
      />

      {/* Finestra conferma uscita dall'app (v. 1.44) */}
      <ExitConfirmModal
        isOpen={showExitModal}
        onCancel={() => setShowExitModal(false)}
        onConfirm={handleExitApp}
      />

      <Toast message={toastMessage} onDismiss={dismissToast} />
    </div>
  );
};

export default App;
