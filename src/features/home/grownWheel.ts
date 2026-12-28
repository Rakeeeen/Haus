import { watchFlick } from '@/features/home/flick';

/** How far down he pushes before it counts as asking (a finger merely landing on the pad moves a few). */
const ASK_PX = 16;
/** Steps this far apart are not one push. */
const APART_MS = 200;
/** No step for this long: the flick is over. */
const QUIET_MS = 150;

/**
 * While a card has the window the page holds still, a push downwards asks for the rest back (`giveBack`), and what is left of
 * that push is swallowed so it does not run on past the card; the next push scrolls as ever. One listener from start to
 * end: a browser lets a flick be held only if its very first step was. Returns how to stop watching (a flick already asked
 * with is still seen to its end).
 */
export function watchGrownWheel(giveBack: () => void): () => void {
  let pushed = 0;
  let last = 0;
  let quiet = 0;
  let flick: ReturnType<typeof watchFlick> | null = null;
  const stop = () => {
    window.clearTimeout(quiet);
    window.removeEventListener('wheel', onWheel);
  };
  const rest = () => {
    window.clearTimeout(quiet);
    quiet = window.setTimeout(stop, QUIET_MS);
  };
  function onWheel(e: WheelEvent) {
    // A dialog over the page scrolls itself, and a pinch is a zoom.
    if (e.ctrlKey || (e.target instanceof Element && e.target.closest('[role="dialog"]'))) return;
    if (flick) {
      if (flick(e.deltaY, e.timeStamp)) { stop(); return; }
      e.preventDefault();
      rest();
      return;
    }
    e.preventDefault();
    if (e.timeStamp - last > APART_MS) pushed = 0;
    last = e.timeStamp;
    pushed = e.deltaY > 0 && e.deltaY > Math.abs(e.deltaX) ? pushed + e.deltaY : 0;
    if (pushed < ASK_PX) return;
    flick = watchFlick(e.timeStamp);
    rest();
    giveBack();
  }
  window.addEventListener('wheel', onWheel, { passive: false });
  return () => { if (!flick) stop(); };
}
