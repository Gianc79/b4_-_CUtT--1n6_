import { useEffect, useRef, useState } from 'react';
import { Capacitor, PluginListenerHandle } from '@capacitor/core';
import { Keyboard } from '@capacitor/keyboard';

export const PROVISIONAL_KEYBOARD_HEIGHT = 320;
export const KEYBOARD_SCROLL_DURATION_MS = 420;

const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

/**
 * Anima dolcemente lo scrollTop di un contenitore usando requestAnimationFrame
 * con curva easeOutCubic (durata predefinita 420ms).
 * Restituisce una funzione per annullare l'animazione in corso.
 */
export function animateScrollTop(
  container: HTMLElement,
  targetScrollTop: number,
  duration = KEYBOARD_SCROLL_DURATION_MS,
  onComplete?: () => void
): () => void {
  const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
  const clampedTarget = Math.max(0, Math.min(targetScrollTop, maxScroll));
  const start = container.scrollTop;
  const diff = clampedTarget - start;

  if (Math.abs(diff) < 1 || duration <= 0) {
    container.scrollTop = clampedTarget;
    onComplete?.();
    return () => {};
  }

  let rafId = 0;
  let cancelled = false;
  const startTime = performance.now();

  const step = (now: number) => {
    if (cancelled) return;
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / duration);
    const eased = easeOutCubic(progress);

    container.scrollTop = start + diff * eased;

    if (progress < 1) {
      rafId = window.requestAnimationFrame(step);
    } else {
      container.scrollTop = clampedTarget;
      onComplete?.();
    }
  };

  rafId = window.requestAnimationFrame(step);

  return () => {
    cancelled = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
    }
  };
}

function isEditableElement(target: EventTarget | null): target is HTMLElement {
  if (!(target instanceof HTMLElement)) return false;
  if (target.closest('.th-filter-popover, .diameter-popover')) return false;
  if (target instanceof HTMLInputElement) {
    if (target.readOnly || target.disabled) return false;
    const nonTextTypes = new Set([
      'button',
      'submit',
      'reset',
      'checkbox',
      'radio',
      'file',
      'range',
      'color',
      'image',
      'hidden',
    ]);
    return !nonTextTypes.has(target.type);
  }
  if (target instanceof HTMLTextAreaElement) {
    return !target.readOnly && !target.disabled;
  }
  return target.isContentEditable;
}

function isSmartphoneKeyboardContext(): boolean {
  if (Capacitor.isNativePlatform()) return true;
  if (typeof window === 'undefined') return false;
  const coarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  return coarsePointer || window.innerWidth < 768;
}

function computeTargetScrollTop(
  container: HTMLElement,
  focusedEl: HTMLElement,
  keyboardHeight: number
): number | null {
  const containerRect = container.getBoundingClientRect();
  const elRect = focusedEl.getBoundingClientRect();

  const topSafe = containerRect.top + 16;
  const bottomSafe = containerRect.bottom - keyboardHeight - 24;

  // Se lo spazio utile è molto stretto (es. smartphone landscape), centra l'elemento nella banda visibile
  if (bottomSafe <= topSafe + elRect.height) {
    const bandCenter = (topSafe + Math.max(topSafe, bottomSafe)) / 2;
    const elCenter = (elRect.top + elRect.bottom) / 2;
    const delta = elCenter - bandCenter;
    if (Math.abs(delta) < 6) return null;
    return Math.max(0, container.scrollTop + delta);
  }

  // Se l'elemento è già completamente nell'area visibile sopra la tastiera, non scorrere
  if (elRect.top >= topSafe && elRect.bottom <= bottomSafe) {
    return null;
  }

  // Elemento coperto dalla tastiera o troppo vicino al bordo inferiore: scorri in salita
  if (elRect.bottom > bottomSafe) {
    const desiredDelta = elRect.bottom - bottomSafe + 16;
    const maxSafeDelta = Math.max(0, elRect.top - topSafe);
    const delta = Math.min(desiredDelta, maxSafeDelta > 0 ? maxSafeDelta : desiredDelta);
    return Math.max(0, container.scrollTop + delta);
  }

  // Elemento parzialmente coperto dalla fascia superiore
  if (elRect.top < topSafe) {
    const delta = elRect.top - topSafe;
    return Math.max(0, container.scrollTop + delta);
  }

  return null;
}

export interface UseKeyboardScrollResult {
  keyboardHeight: number;
  isKeyboardOpen: boolean;
}

/**
 * Gestisce la tastiera su smartphone tramite @capacitor/keyboard
 * (keyboardWillShow, keyboardDidShow, keyboardWillHide) con fallback visualViewport.
 * Restituisce keyboardHeight da applicare come paddingBottom dinamico solo all'area
 * centrale scorrevole, usando 320px provvisori al primo focus e animazione dolce
 * requestAnimationFrame (easeOutCubic, 420ms) sia in salita che al ritorno.
 */
export function useKeyboardScroll(
  scrollContainerRef: React.RefObject<HTMLDivElement>
): UseKeyboardScrollResult {
  const [keyboardHeight, setKeyboardHeight] = useState<number>(0);

  const keyboardHeightRef = useRef<number>(0);
  const isKeyboardOpenRef = useRef<boolean>(false);
  const nativeKeyboardActiveRef = useRef<boolean>(false);
  const savedScrollTopRef = useRef<number | null>(null);
  const userManuallyScrolledRef = useRef<boolean>(false);
  const cancelScrollAnimRef = useRef<(() => void) | null>(null);
  const pendingFrameRef = useRef<number | null>(null);
  const blurTimerRef = useRef<number | null>(null);
  const baselineViewportHeightRef = useRef<number>(
    typeof window !== 'undefined' ? window.innerHeight : 0
  );

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const cancelActiveAnimation = () => {
      if (pendingFrameRef.current !== null) {
        window.cancelAnimationFrame(pendingFrameRef.current);
        pendingFrameRef.current = null;
      }
      if (cancelScrollAnimRef.current) {
        cancelScrollAnimRef.current();
        cancelScrollAnimRef.current = null;
      }
    };

    const clearBlurTimer = () => {
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
        blurTimerRef.current = null;
      }
    };

    const scheduleScrollToElement = (el: HTMLElement | null, kbHeight: number) => {
      if (!el || !container.contains(el)) return;
      if (pendingFrameRef.current !== null) {
        window.cancelAnimationFrame(pendingFrameRef.current);
      }
      // Attende il commit del paddingBottom dinamico prima di calcolare il target
      pendingFrameRef.current = window.requestAnimationFrame(() => {
        pendingFrameRef.current = null;
        if (!isKeyboardOpenRef.current) return;
        const target = computeTargetScrollTop(container, el, kbHeight);
        if (target === null) return;
        if (cancelScrollAnimRef.current) {
          cancelScrollAnimRef.current();
        }
        cancelScrollAnimRef.current = animateScrollTop(
          container,
          target,
          KEYBOARD_SCROLL_DURATION_MS,
          () => {
            cancelScrollAnimRef.current = null;
          }
        );
      });
    };

    const openOrUpdateKeyboard = (nextHeight: number, focusedEl: HTMLElement | null) => {
      const effectiveHeight = Math.max(0, Math.round(nextHeight));
      if (effectiveHeight <= 0) return;

      clearBlurTimer();

      if (!isKeyboardOpenRef.current) {
        isKeyboardOpenRef.current = true;
        savedScrollTopRef.current = container.scrollTop;
        userManuallyScrolledRef.current = false;
      }

      if (keyboardHeightRef.current !== effectiveHeight) {
        keyboardHeightRef.current = effectiveHeight;
        setKeyboardHeight(effectiveHeight);
      }

      const activeTarget =
        focusedEl && container.contains(focusedEl)
          ? focusedEl
          : isEditableElement(document.activeElement) &&
            container.contains(document.activeElement)
          ? document.activeElement
          : null;

      scheduleScrollToElement(activeTarget, effectiveHeight);
    };

    const closeKeyboardSmoothly = () => {
      clearBlurTimer();

      if (!isKeyboardOpenRef.current && keyboardHeightRef.current === 0) {
        return;
      }

      const currentKbHeight = keyboardHeightRef.current;
      isKeyboardOpenRef.current = false;
      cancelActiveAnimation();

      // Altezza massima naturale senza il paddingBottom della tastiera
      const naturalMaxScroll = Math.max(
        0,
        container.scrollHeight - currentKbHeight - container.clientHeight
      );

      const returnTarget =
        !userManuallyScrolledRef.current && savedScrollTopRef.current !== null
          ? Math.min(savedScrollTopRef.current, naturalMaxScroll)
          : Math.min(container.scrollTop, naturalMaxScroll);

      // Mantiene il paddingBottom durante i 420ms di ritorno dolce, poi lo azzera senza scatti
      cancelScrollAnimRef.current = animateScrollTop(
        container,
        returnTarget,
        KEYBOARD_SCROLL_DURATION_MS,
        () => {
          cancelScrollAnimRef.current = null;
          if (!isKeyboardOpenRef.current) {
            keyboardHeightRef.current = 0;
            savedScrollTopRef.current = null;
            userManuallyScrolledRef.current = false;
            setKeyboardHeight(0);
          }
        }
      );
    };

    // Interrompe l'animazione se l'utente scorre manualmente con dito o rotellina
    const handleManualInteraction = () => {
      if (cancelScrollAnimRef.current) {
        cancelScrollAnimRef.current();
        cancelScrollAnimRef.current = null;
      }
      if (isKeyboardOpenRef.current) {
        userManuallyScrolledRef.current = true;
      }
    };

    // 1) Primo focus su input: applica subito il valore provvisorio 320px e avvia lo scroll dolce
    const handleFocusIn = (e: FocusEvent) => {
      if (!isSmartphoneKeyboardContext()) return;
      if (!isEditableElement(e.target) || !container.contains(e.target)) return;

      clearBlurTimer();

      const nextHeight =
        keyboardHeightRef.current > 0
          ? keyboardHeightRef.current
          : PROVISIONAL_KEYBOARD_HEIGHT;

      openOrUpdateKeyboard(nextHeight, e.target);
    };

    const handleFocusOut = () => {
      if (!isKeyboardOpenRef.current) return;
      clearBlurTimer();

      blurTimerRef.current = window.setTimeout(() => {
        blurTimerRef.current = null;
        const active = document.activeElement;
        if (isEditableElement(active) && container.contains(active)) {
          return;
        }
        closeKeyboardSmoothly();
      }, 180);
    };

    container.addEventListener('focusin', handleFocusIn);
    container.addEventListener('focusout', handleFocusOut);
    container.addEventListener('touchstart', handleManualInteraction, { passive: true });
    container.addEventListener('wheel', handleManualInteraction, { passive: true });

    // 2) Listener nativi @capacitor/keyboard (Android / iOS APK)
    const listenerHandles: PluginListenerHandle[] = [];
    let isDisposed = false;

    const setupCapacitorKeyboard = async () => {
      if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('Keyboard')) {
        return;
      }
      try {
        const willShowHandle = await Keyboard.addListener('keyboardWillShow', info => {
          nativeKeyboardActiveRef.current = true;
          const kbHeight =
            info && typeof info.keyboardHeight === 'number' && info.keyboardHeight > 0
              ? info.keyboardHeight
              : PROVISIONAL_KEYBOARD_HEIGHT;
          openOrUpdateKeyboard(kbHeight, null);
        });

        const didShowHandle = await Keyboard.addListener('keyboardDidShow', info => {
          nativeKeyboardActiveRef.current = true;
          const kbHeight =
            info && typeof info.keyboardHeight === 'number' && info.keyboardHeight > 0
              ? info.keyboardHeight
              : keyboardHeightRef.current || PROVISIONAL_KEYBOARD_HEIGHT;
          openOrUpdateKeyboard(kbHeight, null);
        });

        const willHideHandle = await Keyboard.addListener('keyboardWillHide', () => {
          nativeKeyboardActiveRef.current = true;
          closeKeyboardSmoothly();
        });

        if (isDisposed) {
          void willShowHandle.remove();
          void didShowHandle.remove();
          void willHideHandle.remove();
        } else {
          listenerHandles.push(willShowHandle, didShowHandle, willHideHandle);
        }
      } catch {
        // Su browser PWA senza runtime nativo, resta attivo il fallback visualViewport
      }
    };

    void setupCapacitorKeyboard();

    // 3) Fallback visualViewport (PWA su browser smartphone)
    const vv = window.visualViewport;
    let visualViewportKeyboardOpened = false;

    const updateBaselineHeight = () => {
      if (!isKeyboardOpenRef.current) {
        const containerHeight = container.parentElement?.clientHeight || window.innerHeight;
        baselineViewportHeightRef.current = Math.max(containerHeight, window.innerHeight);
      }
    };

    const handleVisualViewportResize = () => {
      if (nativeKeyboardActiveRef.current || !vv) return;
      if (!isSmartphoneKeyboardContext()) return;

      const wrapperHeight = container.parentElement?.clientHeight || 0;
      const referenceHeight = Math.max(
        wrapperHeight,
        baselineViewportHeightRef.current,
        window.innerHeight
      );
      const detectedHeight = Math.round(referenceHeight - vv.height - vv.offsetTop);

      if (detectedHeight > 100) {
        visualViewportKeyboardOpened = true;
        openOrUpdateKeyboard(detectedHeight, null);
      } else if (detectedHeight <= 80 && isKeyboardOpenRef.current) {
        const active = document.activeElement;
        if (
          visualViewportKeyboardOpened ||
          !isEditableElement(active) ||
          !container.contains(active)
        ) {
          visualViewportKeyboardOpened = false;
          closeKeyboardSmoothly();
        }
      }
    };

    if (vv) {
      vv.addEventListener('resize', handleVisualViewportResize);
    }
    window.addEventListener('orientationchange', updateBaselineHeight);
    window.addEventListener('resize', updateBaselineHeight);

    return () => {
      isDisposed = true;
      clearBlurTimer();
      cancelActiveAnimation();

      container.removeEventListener('focusin', handleFocusIn);
      container.removeEventListener('focusout', handleFocusOut);
      container.removeEventListener('touchstart', handleManualInteraction);
      container.removeEventListener('wheel', handleManualInteraction);

      if (vv) {
        vv.removeEventListener('resize', handleVisualViewportResize);
      }
      window.removeEventListener('orientationchange', updateBaselineHeight);
      window.removeEventListener('resize', updateBaselineHeight);

      for (const handle of listenerHandles) {
        void handle.remove();
      }
    };
  }, [scrollContainerRef]);

  return {
    keyboardHeight,
    isKeyboardOpen: keyboardHeight > 0,
  };
}
