import { useEffect } from 'react';
import { historySwipe } from '@/ui/historySwipeDecision';
import { createWheelSwipes, WHEEL_IDLE_MS } from '@/ui/wheelPager';
import { appLeavesSwipeToPage } from '@/lib/desktopShell';

/** An installed Chrome app on a Mac: its window has no back / forward swipe of its own. A browser tab and a Safari web app
 *  do, so they are left alone (or one swipe would go back twice). */
function lacksHistorySwipe(): boolean {
  return 'userAgentData' in navigator && /Mac/.test(navigator.platform) && !!window.matchMedia?.('(display-mode: standalone)').matches;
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
      if (way === 'back') window.history.back();
      else if (way === 'forward') window.history.forward();
    };
    const onWheel = (e: WheelEvent) => {
      // Asked at each swipe: the Mac app sets its word only after the page has loaded.
      if (!chromeApp && !appLeavesSwipeToPage()) return;
      if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      const delta = e.deltaMode === 1 ? e.deltaX * 16 : e.deltaX;
      const step = swipes.step(delta, performance.now());
      if (step.started) { travelled = 0; spoiled = false; }
      if (e.defaultPrevented || isTaken(e.target, delta)) spoiled = true;
      travelled += step.move;
      window.clearTimeout(idle);
      if (step.released) { decide(); return; }
      idle = window.setTimeout(() => { if (swipes.stop()) decide(); }, WHEEL_IDLE_MS);
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => { window.removeEventListener('wheel', onWheel); window.clearTimeout(idle); };
  }, []);
}
