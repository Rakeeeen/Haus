import { useEffect } from 'react';
import { HISTORY_SWIPE_PX, historySwipe, lockAxis } from '@/ui/historySwipeDecision';
import { clearSwipe, endSwipe, pullSwipe } from '@/ui/historySwipeView';
import { createWheelSwipes, WHEEL_IDLE_MS } from '@/ui/wheelPager';
import { appLeavesSwipeToPage, onDesktopEvent } from '@/lib/desktopShell';

/** An installed Chrome app on a Mac: its window has no back / forward swipe of its own. A browser tab and a Safari web app
 *  do, so they are left alone (or one swipe would go back twice). */
function lacksHistorySwipe(): boolean {
  return 'userAgentData' in navigator && /Mac/.test(navigator.platform) && !!window.matchMedia?.('(display-mode: standalone)').matches;
}

/** Whether there is a page to go to that way (where the browser says: the Navigation API; elsewhere, assumed). */
function canGo(way: 'back' | 'forward'): boolean {
  const navigation = (window as unknown as { navigation?: { canGoBack?: boolean; canGoForward?: boolean } }).navigation;
  const can = way === 'back' ? navigation?.canGoBack : navigation?.canGoForward;
  return can ?? true;
}

/** Whether something under the pointer wants this sideways step for itself, as the browser would judge it. */
function isTaken(target: EventTarget | null, dx: number): boolean {
  if (document.documentElement.style.overscrollBehaviorX === 'none') return true; // over a swipe row (ui/swipeMotion)
  for (let el = target instanceof Element ? target : null; el && el !== document.documentElement; el = el.parentElement) {
    if (el.matches('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return true;
    const style = getComputedStyle(el);
    if (style.overscrollBehaviorX === 'contain' || style.overscrollBehaviorX === 'none') return true;
    const scrolls = (style.overflowX === 'auto' || style.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 1;
    // Measured from the left edge: a right-to-left row's `scrollLeft` is 0 at its right end and negative from there.
    const max = el.scrollWidth - el.clientWidth;
    const fromLeft = style.direction === 'rtl' ? max + el.scrollLeft : el.scrollLeft;
    if (scrolls && (dx < 0 ? fromLeft > 0 : fromLeft < max - 1)) return true;
  }
  return false;
}

const px = (e: WheelEvent, d: number) => (e.deltaMode === 1 ? d * 16 : d);

/**
 * Two fingers sideways on the trackpad goes back or forward a page where the window itself can't (or, in the Mac app, where
 * it does it badly).
 *
 * In the Mac app the trackpad's own phases arrive (`haus:scroll`, `desktop/src-tauri/src/scroll_phase.rs`): the gesture
 * begins when the fingers land, its direction is locked once (a sideways gesture never scrolls the page up or down, and an
 * up-and-down one never swipes), and the page changes only when the fingers lift, if they travelled far enough. Anywhere
 * else the lift is guessed from the wheel steps dying away (`createWheelSwipes`).
 */
export function useHistorySwipe(): void {
  useEffect(() => {
    const chromeApp = lacksHistorySwipe();
    const swipes = createWheelSwipes();
    let travelled = 0;
    let spoiled = false;
    let idle = 0;

    // Phase mode (the Mac app, once it has said a gesture began).
    let phased = false;
    let fingers = false;
    let sumX = 0;
    let sumY = 0;
    let axis: 'x' | 'y' | null = null;
    let momentumUntil = 0;

    const finish = () => {
      const way = spoiled ? null : historySwipe(travelled);
      travelled = 0;
      spoiled = true; // decided: what is left of this swipe is nothing
      const goes = way !== null && canGo(way);
      endSwipe(goes);
      if (goes && way === 'back') window.history.back();
      else if (goes) window.history.forward();
    };

    const offBegan = onDesktopEvent<string>('scroll', (phase) => {
      phased = true;
      if (phase === 'began') {
        fingers = true; sumX = 0; sumY = 0; axis = null; travelled = 0; spoiled = false;
        clearSwipe();
      } else if (fingers) {
        fingers = false;
        if (axis === 'x') { momentumUntil = performance.now() + 600; finish(); }
        else clearSwipe();
      }
    });

    const onPhasedWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      const dx = px(e, e.deltaX);
      const dy = px(e, e.deltaY);
      if (!fingers) {
        // The coasting after the fingers left: a sideways swipe's must not scroll the page either.
        if (axis === 'x' && performance.now() < momentumUntil) { e.preventDefault(); momentumUntil = performance.now() + 150; }
        return;
      }
      if (axis === null) {
        sumX += dx; sumY += dy;
        axis = lockAxis(sumX, sumY);
        if (axis === 'x') { travelled = sumX; spoiled = isTaken(e.target, dx); }
        else return;
      } else if (axis === 'x') travelled += dx;
      else return;
      if (spoiled || isTaken(e.target, dx)) { spoiled = true; clearSwipe(); return; }
      e.preventDefault();
      if (travelled !== 0 && canGo(travelled < 0 ? 'back' : 'forward')) pullSwipe(travelled, HISTORY_SWIPE_PX);
    };

    const onWheel = (e: WheelEvent) => {
      // Asked at each swipe: the Mac app sets its word only after the page has loaded.
      if (!chromeApp && !appLeavesSwipeToPage()) return;
      if (phased) { onPhasedWheel(e); return; }
      if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      const delta = px(e, e.deltaX);
      const step = swipes.step(delta, performance.now());
      if (step.started) { travelled = 0; spoiled = false; }
      if (e.defaultPrevented || isTaken(e.target, delta)) { if (!spoiled) clearSwipe(); spoiled = true; }
      travelled += step.move;
      // The arrow follows the fingers while the swipe still counts, and only toward a page there is.
      if (!spoiled && travelled !== 0 && canGo(travelled < 0 ? 'back' : 'forward')) pullSwipe(travelled, HISTORY_SWIPE_PX);
      window.clearTimeout(idle);
      if (step.released) { finish(); return; }
      idle = window.setTimeout(() => { if (swipes.stop()) finish(); }, WHEEL_IDLE_MS);
    };
    // Not passive: a sideways gesture must be able to stop the page's own scrolling.
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => { window.removeEventListener('wheel', onWheel); offBegan(); window.clearTimeout(idle); };
  }, []);
}
