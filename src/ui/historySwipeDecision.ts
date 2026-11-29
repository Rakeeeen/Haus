/** A two-finger swipe across the trackpad, taken as the browser's own back / forward. */

/** How far the fingers must travel sideways, in wheel px, before it counts. */
export const HISTORY_SWIPE_PX = 120;

/**
 * Where a finished swipe goes. `travelled` is the sum of its sideways wheel steps: negative is fingers moving right (as with
 * natural scrolling), which goes back. Null when it was too short.
 */
export function historySwipe(travelled: number): 'back' | 'forward' | null {
  if (Math.abs(travelled) < HISTORY_SWIPE_PX) return null;
  return travelled < 0 ? 'back' : 'forward';
}
