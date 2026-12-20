/** Reading a trackpad's sideways steps (ui/wheelPager): how fast the hand is going, and whether it has lifted. */

/** Recent movement of the hand: `(time ms, step px)` pairs, leftward positive. Velocity is taken over the last `windowMs` — short, so a hand that has turned back reads as turning back, not as the fast pull before it. */
export function velocityOf(samples: ReadonlyArray<readonly [number, number]>, now: number, windowMs = 60): number {
  const recent = samples.filter(([t]) => now - t <= windowMs);
  if (recent.length === 0) return 0;
  const span = Math.max(16, now - recent[0][0]);
  return recent.reduce((sum, [, step]) => sum + step, 0) / span;
}

/** The fingers have lifted and the Mac is coasting: steps that only ever shrink, well under the strongest (`peak`). */
export function isCoasting(deltas: readonly number[], peak: number): boolean {
  if (deltas.length < 4) return false;
  const [a, b, c, e] = deltas.slice(-4);
  // Momentum dies away step by step, and strictly; a hand dragging along steadily doesn't (equal or uneven steps).
  return a > b && b > c && c > e && e > 0 && e <= peak * 0.5;
}
