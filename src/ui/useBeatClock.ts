import { useEffect, useRef } from 'react';
import { stillMotion, useLight } from '@/lib/performanceMode';

/**
 * Moves what is inside a box a frame at a time, by handing `draw` the box and the time in seconds (the same clock for every
 * box, so what is drawn from it stays together). Script rather than CSS animations: the beats are his own, each its own
 * length, and the heart, the drops and the trace must stay on the same one. (It also held up where CSS animations once
 * dropped frames, in the old WebKit app.)
 *
 * It runs only while the box is on screen, and not at all for a device running light or someone who asked for less motion.
 * `draw` must stay the same function while what it draws is the same (module level, or memoised).
 */
export function useBeatClock<T extends HTMLElement>(draw: (box: T, seconds: number) => void) {
  const ref = useRef<T>(null);
  const light = useLight();
  useEffect(() => {
    const box = ref.current;
    if (!box || stillMotion() || typeof IntersectionObserver === 'undefined') return;
    let frame = 0;
    const tick = (now: number) => { draw(box, now / 1000); frame = requestAnimationFrame(tick); };
    const stop = () => { cancelAnimationFrame(frame); frame = 0; };
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) stop();
      else if (!frame) frame = requestAnimationFrame(tick);
    });
    watch.observe(box);
    return () => { watch.disconnect(); stop(); };
  }, [draw, light]);
  return ref;
}
