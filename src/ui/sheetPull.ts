/**
 * Pulling a phone's bottom sheet down closes it, from anywhere on it, as on an iPhone. While the finger is down the sheet is
 * under the finger; let go and it either leaves or springs back. A pull only begins when it is mostly downward and nothing
 * under the finger still has something to scroll back up to (the head can be pulled at any time). While the keyboard is up
 * only the head pulls: there a downward drag is someone looking back up the form, not closing it.
 *
 * Moves the `translate` property, so it adds to whatever `transform` or animation already places the sheet.
 */

/** A pull this far (px), or this fast (px per ms), closes the sheet. */
export const PULL_PX = 90;
const FLICK_PX_MS = 0.5;
const PHONE = '(max-width: 639px)';
const LEAVE_MS = 200;

export const pullCloses = (distance: number, velocity: number): boolean =>
  distance > 0 && (velocity > FLICK_PX_MS || (distance > PULL_PX && velocity > -FLICK_PX_MS));

/** Whether a downward drag starting on `target` belongs to something inside the sheet that can still scroll up. */
function scrolledBelowTop(target: Element, sheet: Element): boolean {
  for (let el: Element | null = target; el; el = el.parentElement) {
    if (el.scrollTop > 0) return true;
    if (el === sheet) break;
  }
  return false;
}

// audit-disable-line fn-size — one pull on a sheet, from touch to release: its steps share the gesture
export function attachSheetPull(sheet: HTMLElement, close: () => void): () => void {
  let from: { x: number; y: number; target: Element } | null = null;
  let pulling = false;
  let distance = 0;
  let samples: Array<[number, number]> = []; // (time, y) of the last tenth of a second
  let timer = 0;

  const settle = (to: string, ms: number, easing: string) => {
    sheet.style.transition = `translate ${ms}ms ${easing}`;
    sheet.style.translate = to;
  };
  const reset = () => { sheet.style.transition = ''; sheet.style.translate = ''; };

  const start = (e: TouchEvent) => {
    const target = e.target as Element;
    // A sheet opened from inside this one is pulled by itself.
    const mine = target.closest('[data-sheet]') === sheet;
    const typing = document.documentElement.hasAttribute('data-keyboard') && !target.closest('[data-pull-head]');
    from = mine && !typing && e.touches.length === 1 && window.matchMedia(PHONE).matches ? { x: e.touches[0].clientX, y: e.touches[0].clientY, target } : null;
    pulling = false;
  };

  const move = (e: TouchEvent) => {
    if (!from) return;
    const { clientX, clientY } = e.touches[0];
    const dx = clientX - from.x;
    const dy = clientY - from.y;
    if (!pulling) {
      if (dx === 0 && dy === 0) return;
      // Decided on the first movement: once the browser starts scrolling, the touch can't be taken back.
      const head = !!from.target.closest('[data-pull-head]');
      if (e.touches.length > 1 || !e.cancelable || dy <= Math.abs(dx) || (!head && scrolledBelowTop(from.target, sheet))) { from = null; return; }
      pulling = true;
      window.clearTimeout(timer);
      sheet.style.transition = 'none';
      samples = [];
    }
    e.preventDefault();
    distance = Math.max(0, dy);
    sheet.style.translate = `0 ${distance}px`;
    const now = e.timeStamp;
    samples = [...samples.filter(([t]) => now - t < 100), [now, clientY]];
  };

  const end = (e: TouchEvent) => {
    if (!from || !pulling) { from = null; return; }
    from = null;
    const recent = samples.filter(([t]) => e.timeStamp - t < 100);
    const [first, last] = [recent[0], recent[recent.length - 1]];
    const velocity = first && last && last[0] > first[0] ? (last[1] - first[1]) / (last[0] - first[0]) : 0;
    if (e.type === 'touchend' && pullCloses(distance, velocity)) {
      settle('0 calc(100% + 8px)', LEAVE_MS, 'cubic-bezier(0.23, 1, 0.32, 1)');
      // Gone first, then closed; should it refuse to close, it comes back.
      timer = window.setTimeout(() => { close(); timer = window.setTimeout(reset, 500); }, LEAVE_MS);
    } else {
      settle('0 0px', 450, 'var(--spring)');
      timer = window.setTimeout(reset, 450);
    }
  };

  sheet.setAttribute('data-sheet', '');
  sheet.addEventListener('touchstart', start, { passive: true });
  sheet.addEventListener('touchmove', move, { passive: false });
  sheet.addEventListener('touchend', end);
  sheet.addEventListener('touchcancel', end);
  return () => {
    window.clearTimeout(timer);
    sheet.removeEventListener('touchstart', start);
    sheet.removeEventListener('touchmove', move);
    sheet.removeEventListener('touchend', end);
    sheet.removeEventListener('touchcancel', end);
  };
}
