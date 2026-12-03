/**
 * The Mac app's zoom is the magnifying kind (a pinch in Safari): the view is enlarged around the pointer and the page stays
 * laid out as it is (`desktop/src-tauri/src/zoom.rs`). These are the steps the page asks it for: a factor to multiply the
 * zoom by, or `0` to put it back to 1.
 */

/** One step of ⌘+ / ⌘−. */
export const KEY_STEP = 1.25;
/** How far the wheel turns (in pixels) to double the zoom; and the most one wheel event counts, so a fast flick of a mouse
 *  wheel doesn't jump. */
const WHEEL_PER_DOUBLING = 200;
const WHEEL_MOST = 100;
const LINE_PX = 40;

/** The factor ⌘ with = / + / − / 0 asks for, if the key is one of them. */
export function zoomKeyFactor(key: string, meta: boolean): number | null {
  if (!meta) return null;
  if (key === '=' || key === '+') return KEY_STEP;
  if (key === '-' || key === '_') return 1 / KEY_STEP;
  if (key === '0') return 0;
  return null;
}

/** The factor one wheel event with ⌘ or ⌃ asks for: up enlarges, down shrinks. `pixels` says whether `deltaY` is in pixels
 *  (otherwise lines). */
export function wheelZoomFactor(deltaY: number, pixels: boolean): number {
  const turned = Math.max(-WHEEL_MOST, Math.min(WHEEL_MOST, pixels ? deltaY : deltaY * LINE_PX));
  return 2 ** (-turned / WHEEL_PER_DOUBLING);
}
