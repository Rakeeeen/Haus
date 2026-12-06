import { useEffect } from 'react';
import { HISTORY_SWIPE_PX, historySwipe } from '@/ui/historySwipeDecision';
import { clearSwipe, endSwipe, pullSwipe } from '@/ui/historySwipeView';
import { createWheelSwipes, WHEEL_IDLE_MS } from '@/ui/wheelPager';
import { appLeavesSwipeToPage } from '@/lib/desktopShell';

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
    if (scrolls && (dx < 0 ? el.scrollLeft > 0 : el.scrollLeft + el.clientWidth < el.scrollWidth - 1)) return true;
  }
  return false;
}

/** Two fingers sideways on the trackpad goes back or forward a page where the window itself can't (or, in the Mac app, where it does it badly). */
export function useHistorySwipe(): void {
  useEffect(() => {
    const chromeApp = lacksHistorySwipe();
    const swipes = createWheelSwipes();
    let travelled = 0;
    let spoiled = false;
    let idle = 0;
    const decide = () => {
      const way = spoiled ? null : historySwipe(travelled);
      travelled = 0;
      spoiled = true; // decided: what is left of this swipe is nothing
      const goes = way !== null && canGo(way);
      endSwipe(goes);
      if (goes && way === 'back') window.history.back();
      else if (goes) window.history.forward();
    };
    const onWheel = (e: WheelEvent) => {
      // Asked at each swipe: the Mac app sets its word only after the page has loaded.
      if (!chromeApp && !appLeavesSwipeToPage()) return;
      if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      const delta = e.deltaMode === 1 ? e.deltaX * 16 : e.deltaX;
      const step = swipes.step(delta, performance.now());
      if (step.started) { travelled = 0; spoiled = false; }
      if (e.defaultPrevented || isTaken(e.target, delta)) { if (!spoiled) clearSwipe(); spoiled = true; }
      travelled += step.move;
      // The arrow follows the fingers while the swipe still counts, and only toward a page there is.
      if (!spoiled && travelled !== 0 && canGo(travelled < 0 ? 'back' : 'forward')) pullSwipe(travelled, HISTORY_SWIPE_PX);
      window.clearTimeout(idle);
      if (step.released) { decide(); return; }
      idle = window.setTimeout(() => { if (swipes.stop()) decide(); }, WHEEL_IDLE_MS);
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => { window.removeEventListener('wheel', onWheel); window.clearTimeout(idle); };
  }, []);
}
