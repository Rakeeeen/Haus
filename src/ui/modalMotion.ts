/** Where AppModal's dialog comes out of, and how it moves: from the control that opened it, or up from a phone's edge. */

const PRESSABLE = 'button, a, [role="button"], [role="tab"], [data-origin]';

/**
 * What was pressed last, remembered at the press (Safari doesn't focus a clicked button, and by the time a dialog opens the
 * pointer may be elsewhere). `el` is kept, not only where it was: a word or a button can move (a greeting that changes, a list
 * that re-sorts), and the dialog should come out of — and go back into — where it is *now*. `fixed` is for a big thing (a task's
 * card, a row), which the dialog comes out of at the spot that was pressed on it, not at its middle.
 */
export interface Press { el: Element | null; x: number; y: number; fixed: boolean; at: number }
let lastPress: Press | null = null;
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (e) => {
    const el = (e.target as Element | null)?.closest?.(PRESSABLE) ?? null;
    if (!el) { lastPress = { el: null, x: e.clientX, y: e.clientY, fixed: true, at: Date.now() }; return; }
    const r = el.getBoundingClientRect();
    const fixed = r.width > 260 || r.height > 110;
    lastPress = { el, x: fixed ? e.clientX : r.left + r.width / 2, y: fixed ? e.clientY : r.top + r.height / 2, fixed, at: Date.now() };
  }, true);
}

/** The control that opened the dialog: the one just pressed, or — opened from the keyboard — the one with focus. */
export function pickTrigger(): Press | null {
  if (lastPress && Date.now() - lastPress.at < 1500) return lastPress;
  const el = document.activeElement;
  if (el && el !== document.body && el.matches?.(PRESSABLE)) {
    const r = el.getBoundingClientRect();
    return { el, x: r.left + r.width / 2, y: r.top + r.height / 2, fixed: false, at: Date.now() };
  }
  return null;
}

/** Where the trigger is now: the middle of its element if that is still on the page, else where it was. */
function livePoint(t: Press): { x: number; y: number } {
  if (!t.fixed && t.el?.isConnected) {
    const r = t.el.getBoundingClientRect();
    if (r.width > 0 || r.height > 0) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  return { x: t.x, y: t.y };
}

/** Where the dialog starts (and returns to), as an offset from the middle of the window where it sits. */
type Origin = { x: number; y: number } | null;
export const originOf = (t: Press | null, still: boolean): Origin => {
  if (!t || still) return null;
  const p = livePoint(t);
  return { x: p.x - window.innerWidth / 2, y: p.y - window.innerHeight / 2 };
};

export interface DialogMotion { from: Origin; still: boolean }
const EXIT_EASE = [0.23, 1, 0.32, 1] as const;
/** Comes out of what opened it, small, and settles in the middle; goes back the same way. */
export const DIALOG_VARIANTS = {
  initial: ({ from, still }: DialogMotion) => ({ x: from?.x ?? 0, y: from ? from.y : still ? 0 : 18, scale: from ? 0.4 : still ? 1 : 0.93, opacity: 0 }),
  animate: { x: 0, y: 0, scale: 1, opacity: 1 },
  exit: ({ from, still }: DialogMotion) => ({
    x: from?.x ?? 0, y: from ? from.y : 0, scale: from ? 0.4 : still ? 1 : 0.95, opacity: 0, transition: { duration: 0.22, ease: EXIT_EASE },
  }),
};

/** On a phone the dialog is a sheet from the bottom edge: it slides up, and can be pulled down by its head to close. */
export const SHEET_VARIANTS = {
  initial: ({ still }: DialogMotion) => ({ y: still ? 0 : '100%', opacity: still ? 0 : 1 }),
  animate: { y: 0, opacity: 1 },
  exit: ({ still }: DialogMotion) => ({ y: still ? 0 : '100%', opacity: still ? 0 : 1, transition: { duration: 0.22, ease: EXIT_EASE } }),
};
/** A pull this far, or this fast, closes the sheet. */
export const PULL_TO_CLOSE = 90;
export const FLICK_TO_CLOSE = 500;
