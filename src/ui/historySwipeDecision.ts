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

/** How far a finger must be drawn in from the edge to go back. */
export const EDGE_PULL_PX = 70;

/** Whether a finger that started at the right edge and moved by (`dx`, `dy`) asked to go back: far enough, clearly sideways. */
export const isBackPull = (dx: number, dy: number): boolean => dx <= -EDGE_PULL_PX && lockAxis(dx, dy) === 'x';

/** How much movement (|x| + |y|, wheel px) a gesture needs before its direction is judged. */
const AXIS_LOCK_PX = 8;

/**
 * Which way a gesture is going, judged once and then kept for the whole gesture: sideways ('x') only when it is clearly more
 * sideways than up and down, so a slightly diagonal scroll stays a scroll. Null while it has hardly moved.
 */
export function lockAxis(sumX: number, sumY: number): 'x' | 'y' | null {
  const x = Math.abs(sumX);
  const y = Math.abs(sumY);
  if (x + y < AXIS_LOCK_PX) return null;
  return x > y * 1.5 ? 'x' : 'y';
}
