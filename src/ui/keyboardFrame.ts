/** Where the part of the screen still in view is, while a phone's keyboard covers the rest. All in CSS px. */
export interface KeyboardFrame { top: number; height: number; covered: number }

/** Less than this off the bottom is a toolbar coming or going, not a keyboard. */
const KEYBOARD_PX = 120;

/**
 * `layoutHeight` is the page's own height, which a phone's keyboard leaves as it was; `view` is what can be seen of it
 * (`window.visualViewport`). Null when no keyboard is up (or the page is pinched in, which shrinks the view too).
 */
export function keyboardFrame(layoutHeight: number, view: { height: number; offsetTop: number; scale: number }): KeyboardFrame | null {
  if (view.scale > 1.01 || layoutHeight - view.height < KEYBOARD_PX) return null;
  return { top: view.offsetTop, height: view.height, covered: Math.max(0, layoutHeight - view.offsetTop - view.height) };
}
