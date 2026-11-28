import { animate } from 'framer-motion';
import { SPRING } from '@/ui/springPose';

/** The moving parts of ui/SwipeRow: its spring, the trackpad's stream, and what one row remembers. */

/**
 * Moves a number from `from` to `to` on the system's own spring (the one every other motion in Haus uses), carrying `velocity`
 * (units per second) into it — so a row let go while moving keeps moving a little, then settles, rather than easing along a
 * fixed curve. Resolves false if stopped. Where the browser can't animate (or motion is reduced) it jumps there at once.
 */
export function spring(
  from: number, to: number, velocity: number, onUpdate: (value: number) => void,
  extra: { stiffness?: number; damping?: number; restDelta?: number; restSpeed?: number } = {},
): { done: Promise<boolean>; stop: () => void } {
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (typeof Element === 'undefined' || typeof Element.prototype.animate !== 'function' || reduced) {
    onUpdate(to);
    return { done: Promise.resolve(true), stop: () => {} };
  }
  let settle: (finished: boolean) => void = () => {};
  const done = new Promise<boolean>((resolve) => { settle = resolve; });
  const controls = animate(from, to, {
    type: 'spring', stiffness: SPRING.stiffness, damping: SPRING.damping, mass: SPRING.mass, velocity, restDelta: 0.5, restSpeed: 20, ...extra,
    onUpdate, onComplete: () => settle(true),
  });
  return { done, stop: () => { controls.stop(); settle(false); } };
}

/**
 * The trackpad's sideways stream, seen once for the whole page. A swipe is one stream of wheel steps (a pause of 150 ms starts a
 * new one), and it belongs to the row it began over. That is what keeps a swipe's momentum from going on to the row that slides
 * up into the place of one just deleted — which would delete that one too — or from starting a second swipe on the same row.
 */
export const stream = { id: 0, last: 0, origin: null as Element | null, owner: null as Element | null };
if (typeof document !== 'undefined') {
  document.addEventListener('wheel', (e) => {
    const now = performance.now();
    if (stream.origin === null || now < stream.last || now - stream.last > 150) { stream.id += 1; stream.origin = e.target as Element | null; stream.owner = null; }
    stream.last = now;
  }, { capture: true, passive: true });
}

/** How long with no step at all before the fingers are taken to have stopped and the swipe is decided. */
export const STOPPED_MS = 220;

/** What a row remembers between events. Kept out of React state: it changes every frame. */
export function newSwipeState() {
  type Phase = 'idle' | 'tracking' | 'back' | 'leaving';
  return {
    phase: 'idle' as Phase,
    source: null as 'wheel' | 'pointer' | null,
    pull: 0,                       // how far it has been pulled left, in px (>= 0)
    shown: 0,                      // how far it is drawn to the left right now (the pull, less the resistance; or where a spring has got to)
    anim: null as null | { stop: () => void },
    idle: 0,
    quietUntil: 0,                 // a swipe just ended: the momentum still arriving is not a new one
    pre: { x: 0, y: 0, t: 0 },     // sideways movement seen before a trackpad swipe is recognised, so none of it is lost
    deltas: [] as number[],        // the latest wheel steps, to tell the fingers from their momentum
    steps: [] as Array<[number, number]>,   // (time, step) of the hand's recent movement, for its speed
    peak: 0,
    down: null as null | { id: number; x: number; y: number; last: number; lastT: number; v: number; prev: number },
    swallow: false,
    spent: 0,                      // the stream (see above) this row has already decided on: its tail is not a new swipe
  };
}

let overRows = 0;
/**
 * While the pointer is over a row that can be swiped, the browser's own sideways swipe (back or forward a page) is off:
 * the fingers are on the row. Returns what lets it go again.
 */
export function holdHistorySwipe(): () => void {
  const page = document.documentElement;
  overRows += 1;
  page.style.overscrollBehaviorX = 'none';
  let held = true;
  return () => {
    if (!held) return;
    held = false;
    overRows -= 1;
    if (overRows === 0) page.style.overscrollBehaviorX = '';
  };
}

