/** How far a finger must travel sideways to count as a swipe, in px. */
export const SWIPE_MIN_PX = 40;

/**
 * Where a swipe across a row of cards lands: dragging to the left brings the next one, to the right the one before, as if
 * pulling them past. Null when the finger didn't go far enough, went mostly up or down, or there is no card that way.
 */
export function swipeTarget<T>(ids: readonly T[], current: T, dx: number, dy: number): T | null {
  if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) <= Math.abs(dy)) return null;
  const at = ids.indexOf(current);
  if (at < 0) return null;
  return ids[at + (dx < 0 ? 1 : -1)] ?? null;
}
