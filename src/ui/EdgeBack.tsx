import React, { useEffect, useRef } from 'react';
import { isBackPull } from '@/ui/historySwipeDecision';

/**
 * In Arabic, back lies to the right: on a touch screen, a finger drawn in from the right edge goes back a page, as Arabic
 * apps do. (The browser's own gesture stays on the left edge; a page can't move it.) A strip as wide as the page's margin
 * takes the finger, so only a touch that begins on it is held back from scrolling: a listener on the whole window made
 * every scroll wait for the page's code. Shown on the pages there is somewhere to go back from.
 */
export const EdgeBack: React.FC = () => {
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = strip.current;
    if (!el) return undefined;
    let from: { x: number; y: number } | null = null;
    const start = (e: TouchEvent) => {
      from = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
      e.preventDefault(); // or the browser takes the edge for its own «forward»
    };
    const end = (e: TouchEvent) => {
      const at = e.changedTouches[0];
      if (from && isBackPull(at.clientX - from.x, at.clientY - from.y)) window.history.back();
      from = null;
    };
    const cancel = () => { from = null; };
    el.addEventListener('touchstart', start, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', cancel);
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', cancel);
    };
  }, []);
  return <div ref={strip} aria-hidden className="hidden rtl:pointer-coarse:block fixed inset-y-0 start-0 w-4 z-20" />;
};
