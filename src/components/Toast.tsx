import React, { useState, useRef, useEffect } from 'react';

interface SwipeDismissState {
  offsetX: number;
  isDragging: boolean;
  isDismissing: boolean;
  handlers: {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => void;
    onTouchStart: (e: React.TouchEvent<HTMLDivElement>) => void;
    onTouchMove: (e: React.TouchEvent<HTMLDivElement>) => void;
    onTouchEnd: (e: React.TouchEvent<HTMLDivElement>) => void;
    onTouchCancel: () => void;
  };
  style: React.CSSProperties;
}

const DISMISS_THRESHOLD_PX = 45;

export function useSwipeRightDismiss(
  activeKey: unknown,
  onDismiss?: () => void
): SwipeDismissState {
  const [offsetX, setOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isDismissing, setIsDismissing] = useState(false);

  const startXRef = useRef<number | null>(null);
  const lastDxRef = useRef<number>(0);
  const pointerIdRef = useRef<number | null>(null);
  const usingTouchRef = useRef<boolean>(false);
  const dismissTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setOffsetX(0);
    setIsDragging(false);
    setIsDismissing(false);
    startXRef.current = null;
    lastDxRef.current = 0;
    pointerIdRef.current = null;
    usingTouchRef.current = false;
    if (dismissTimerRef.current) {
      window.clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
  }, [activeKey]);

  useEffect(() => {
    return () => {
      if (dismissTimerRef.current) {
        window.clearTimeout(dismissTimerRef.current);
      }
    };
  }, []);

  const commitFinish = (dx: number) => {
    setIsDragging(false);
    startXRef.current = null;
    lastDxRef.current = 0;

    if (dx >= DISMISS_THRESHOLD_PX && onDismiss) {
      setIsDismissing(true);
      setOffsetX(Math.max(window.innerWidth || 400, 360));
      dismissTimerRef.current = window.setTimeout(() => {
        onDismiss();
      }, 170);
    } else {
      setOffsetX(0);
    }
  };

  // Touch events dedicati su smartphone (evitano interruzioni pointercancel)
  const onTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!onDismiss || isDismissing || e.touches.length !== 1) return;
    const target = e.target as HTMLElement | null;
    if (target && target.closest('button')) return;
    usingTouchRef.current = true;
    startXRef.current = e.touches[0].clientX;
    lastDxRef.current = 0;
    setIsDragging(true);
  };

  const onTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!usingTouchRef.current || startXRef.current === null || e.touches.length !== 1) return;
    const dx = Math.max(0, e.touches[0].clientX - startXRef.current);
    lastDxRef.current = dx;
    setOffsetX(dx);
  };

  const onTouchEnd = () => {
    if (!usingTouchRef.current) return;
    usingTouchRef.current = false;
    commitFinish(lastDxRef.current);
  };

  const onTouchCancel = () => {
    if (!usingTouchRef.current) return;
    usingTouchRef.current = false;
    commitFinish(lastDxRef.current);
  };

  // Pointer events per desktop / mouse drag
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || usingTouchRef.current) return;
    if (!onDismiss || isDismissing) return;
    const target = e.target as HTMLElement | null;
    if (target && target.closest('button')) return;
    startXRef.current = e.clientX;
    lastDxRef.current = 0;
    pointerIdRef.current = e.pointerId;
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (_) {}
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || usingTouchRef.current) return;
    if (!isDragging || startXRef.current === null) return;
    const dx = Math.max(0, e.clientX - startXRef.current);
    lastDxRef.current = dx;
    setOffsetX(dx);
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || usingTouchRef.current) return;
    if (!isDragging) return;
    if (pointerIdRef.current !== null) {
      try {
        e.currentTarget.releasePointerCapture(pointerIdRef.current);
      } catch (_) {}
    }
    pointerIdRef.current = null;
    const dx = startXRef.current !== null ? Math.max(0, e.clientX - startXRef.current) : lastDxRef.current;
    commitFinish(dx);
  };

  const style: React.CSSProperties =
    isDragging || isDismissing || offsetX > 0
      ? {
          transform: `translate(calc(-50% + ${offsetX}px), 0)`,
          opacity: isDismissing ? 0 : Math.max(0.18, 1 - offsetX / 200),
          transition: isDragging ? 'none' : 'transform 0.17s ease-out, opacity 0.17s ease-out',
          animation: 'none',
        }
      : {};

  return {
    offsetX,
    isDragging,
    isDismissing,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: finishPointerDrag,
      onPointerCancel: finishPointerDrag,
      onTouchStart,
      onTouchMove,
      onTouchEnd,
      onTouchCancel,
    },
    style,
  };
}

interface ToastProps {
  message: string | null;
  onDismiss?: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, onDismiss }) => {
  const swipe = useSwipeRightDismiss(message, onDismiss);

  return (
    <div
      className={`toast ${message ? 'show' : ''} ${swipe.isDragging ? 'is-swiping' : ''}`.trim()}
      role="status"
      aria-live="polite"
      style={message ? swipe.style : undefined}
      {...(message ? swipe.handlers : {})}
    >
      {message || ''}
    </div>
  );
};
