import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Press and hold for `ms` to confirm; letting go early cancels. `progress` (0..1) is for drawing the fill.
 * Keyboard: holding Space or Enter works the same way (a held key repeats `keydown`, so only the first one starts it).
 */
export function useHoldToConfirm(ms: number, onConfirm: () => void) {
  const [progress, setProgress] = useState(0);
  const frame = useRef(0);
  const started = useRef(0);

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    started.current = 0;
    setProgress(0);
  }, []);

  const start = useCallback(() => {
    if (started.current) return;
    started.current = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - started.current) / ms);
      setProgress(p);
      if (p >= 1) { started.current = 0; onConfirm(); return; }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [ms, onConfirm]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return {
    progress,
    handlers: {
      onPointerDown: start,
      onPointerUp: stop,
      onPointerLeave: stop,
      onPointerCancel: stop,
      onKeyDown: (e: React.KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); start(); } },
      onKeyUp: stop,
    },
  };
}
