import React, { useState, useEffect, useRef, useCallback } from 'react';
import { animateScrollTop } from '../hooks/useKeyboardScroll';
import { OfficeScrollUpIcon } from './OfficeIcons';

interface ScrollToTopProps {
  scrollContainerRef?: React.RefObject<HTMLDivElement>;
}

export const ScrollToTop: React.FC<ScrollToTopProps> = ({ scrollContainerRef }) => {
  const [visible, setVisible] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const cancelScrollAnimRef = useRef<(() => void) | null>(null);
  const pendingRafRef = useRef<number | null>(null);
  const lastTriggerAtRef = useRef<number>(0);

  const stopOngoingAnimation = useCallback(() => {
    if (pendingRafRef.current !== null) {
      window.cancelAnimationFrame(pendingRafRef.current);
      pendingRafRef.current = null;
    }
    if (cancelScrollAnimRef.current) {
      cancelScrollAnimRef.current();
      cancelScrollAnimRef.current = null;
    }
  }, []);

  useEffect(() => {
    const scrollEl = scrollContainerRef?.current;
    const target: HTMLElement | Window = scrollEl || window;

    const handleScroll = () => {
      const scrollY = scrollEl
        ? scrollEl.scrollTop
        : window.scrollY || document.documentElement.scrollTop;
      if (scrollY > 180) {
        setVisible(true);

        // Auto-fade dopo 3.5 secondi di inattività (se non stiamo già risalendo)
        if (hideTimerRef.current) {
          window.clearTimeout(hideTimerRef.current);
        }
        hideTimerRef.current = window.setTimeout(() => {
          setVisible(false);
        }, 3500);
      } else {
        setVisible(false);
      }
    };

    target.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      target.removeEventListener('scroll', handleScroll);
      if (hideTimerRef.current) {
        window.clearTimeout(hideTimerRef.current);
      }
      stopOngoingAnimation();
    };
  }, [scrollContainerRef, stopOngoingAnimation]);

  const triggerScrollToTop = useCallback(() => {
    const now = Date.now();
    if (now - lastTriggerAtRef.current < 320) return;
    lastTriggerAtRef.current = now;

    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    stopOngoingAnimation();

    const scrollEl = scrollContainerRef?.current;
    if (scrollEl) {
      // Interrompe immediatamente l'inerzia dello scroll verso il basso su smartphone
      // senza salti di posizione, così il primo tap avvia subito la risalita progressiva.
      const prevOverflowY = scrollEl.style.overflowY;
      scrollEl.style.overflowY = 'hidden';
      void scrollEl.offsetHeight;
      scrollEl.style.overflowY = prevOverflowY;

      const cancelOnUserTouch = () => {
        stopOngoingAnimation();
      };

      pendingRafRef.current = window.requestAnimationFrame(() => {
        pendingRafRef.current = null;
        scrollEl.addEventListener('touchstart', cancelOnUserTouch, {
          once: true,
          passive: true,
        });
        scrollEl.addEventListener('wheel', cancelOnUserTouch, {
          once: true,
          passive: true,
        });

        const cancelAnim = animateScrollTop(scrollEl, 0, 460, () => {
          scrollEl.removeEventListener('touchstart', cancelOnUserTouch);
          scrollEl.removeEventListener('wheel', cancelOnUserTouch);
          cancelScrollAnimRef.current = null;
          setVisible(false);
        });

        cancelScrollAnimRef.current = () => {
          scrollEl.removeEventListener('touchstart', cancelOnUserTouch);
          scrollEl.removeEventListener('wheel', cancelOnUserTouch);
          cancelAnim();
        };
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setVisible(false);
    }
  }, [scrollContainerRef, stopOngoingAnimation]);

  // Listener touchstart non-passive: garantisce risposta al primo tap anche durante scroll inerziale
  useEffect(() => {
    if (!visible) return;
    const btn = buttonRef.current;
    if (!btn) return;

    const handleTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
      triggerScrollToTop();
    };

    btn.addEventListener('touchstart', handleTouchStart, { passive: false });
    return () => {
      btn.removeEventListener('touchstart', handleTouchStart);
    };
  }, [visible, triggerScrollToTop]);

  if (!visible) return null;

  return (
    <button
      ref={buttonRef}
      type="button"
      className="scroll-to-top-btn"
      onClick={triggerScrollToTop}
      aria-label="Torna all'inizio della pagina"
      title="Torna su"
    >
      <OfficeScrollUpIcon size={24} />
    </button>
  );
};
