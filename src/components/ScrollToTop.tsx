import React, { useState, useEffect, useRef } from 'react';
import { animateScrollTop } from '../hooks/useKeyboardScroll';

interface ScrollToTopProps {
  scrollContainerRef?: React.RefObject<HTMLDivElement>;
}

export const ScrollToTop: React.FC<ScrollToTopProps> = ({ scrollContainerRef }) => {
  const [visible, setVisible] = useState(false);
  const hideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const scrollEl = scrollContainerRef?.current;
    const target: HTMLElement | Window = scrollEl || window;

    const handleScroll = () => {
      const scrollY = scrollEl
        ? scrollEl.scrollTop
        : window.scrollY || document.documentElement.scrollTop;
      if (scrollY > 180) {
        setVisible(true);

        // Auto-fade after 3.5 seconds of inactivity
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
    };
  }, [scrollContainerRef]);

  const handleClick = () => {
    const scrollEl = scrollContainerRef?.current;
    if (scrollEl) {
      animateScrollTop(scrollEl, 0, 420);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <button
      type="button"
      className="scroll-to-top-btn"
      onClick={handleClick}
      aria-label="Torna all'inizio della pagina"
      title="Torna su"
    >
      <svg
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M18 15l-6-6-6 6" />
      </svg>
    </button>
  );
};
