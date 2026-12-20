/**
 * Whether something under the pointer wants this sideways step (`dx`, wheel px) for itself, so it must not go back a page.
 * Only what really uses it: a dialog, a field or row that can still scroll that way, or something that says so with
 * `overscroll-behavior-x` alone (the focus carousel). Words being written on a page don't — the fingers are usually over them —
 * and neither does a list that keeps its up-and-down scrolling to itself (`overscroll-contain`, both ways).
 */
export function isSwipeTaken(target: EventTarget | null, dx: number): boolean {
  for (let el = target instanceof Element ? target : null; el && el !== document.documentElement; el = el.parentElement) {
    if (el.matches('[role="dialog"]')) return true;
    const style = getComputedStyle(el);
    const keepsSideways = style.overscrollBehaviorX === 'contain' || style.overscrollBehaviorX === 'none';
    if (keepsSideways && style.overscrollBehaviorY !== style.overscrollBehaviorX) return true;
    const scrolls = el.matches('input, textarea') || style.overflowX === 'auto' || style.overflowX === 'scroll';
    if (!scrolls || el.scrollWidth <= el.clientWidth + 1) continue;
    // Measured from the left edge: a right-to-left row's `scrollLeft` is 0 at its right end and negative from there.
    const max = el.scrollWidth - el.clientWidth;
    const fromLeft = style.direction === 'rtl' ? max + el.scrollLeft : el.scrollLeft;
    if (dx < 0 ? fromLeft > 0 : fromLeft < max - 1) return true;
  }
  return false;
}
