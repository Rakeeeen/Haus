import { animate, type ValueAnimationTransition } from 'framer-motion';
import { stillMotion } from '@/lib/performanceMode';

/**
 * Scrolls to `to` in step with the strips as they fold, unfold or change places (`motion` is theirs). The browser's smooth
 * scroll keeps its own time: it ran ahead of them, and the card rose before it settled. Returns how to stop.
 */
export function followScroll(to: number, motion: ValueAnimationTransition<number>): () => void {
  if (stillMotion()) { window.scrollTo({ top: to, behavior: 'instant' }); return () => {}; }
  const run = animate(window.scrollY, to, { ...motion, onUpdate: (top) => window.scrollTo({ top, behavior: 'instant' }) });
  // A scroll of his own that is let through (not swallowed by `watchGrownWheel`) takes the page back from this one.
  const yieldToHim = (e: WheelEvent) => { if (!e.defaultPrevented) run.stop(); };
  window.addEventListener('wheel', yieldToHim, { passive: true });
  return () => { run.stop(); window.removeEventListener('wheel', yieldToHim); };
}
