/**
 * The water in water's bowl, with no clock and no DOM (the buffers are changed in place for speed; shared/water draws it):
 * how high it stands, and how its surface moves.
 */

/**
 * How high the water stands for `share` (0 to 1) of the goal, given how wide the vessel is on each row (top row first): each
 * glass adds the same amount of water, so the narrow foot of a bowl rises faster than its belly. Returns the surface's place
 * as a share of the height from the top.
 */
export function levelForShare(rows: readonly number[], share: number): number {
  const total = rows.reduce((sum, ink) => sum + ink, 0);
  if (total <= 0) return 1;
  let left = Math.min(1, Math.max(0, share)) * total;
  let top = rows.findIndex((ink) => ink > 0);
  if (left >= total) return top / rows.length;
  for (let y = rows.length - 1; y >= top; y--) {
    if (rows[y] > 0 && rows[y] >= left) {
      top = y;
      return (top + 1 - left / rows[y]) / rows.length;
    }
    left -= rows[y];
  }
  return top / rows.length;
}

/** The surface as a row of columns, each on a spring and pulling its neighbours, and the level they all stand at. */
export interface Surface {
  height: Float32Array;
  speed: Float32Array;
  /** Where the water stands (a share of the height from the top), and how fast that is changing. */
  level: number;
  rise: number;
}

const SPRING = 0.012;
const DRAG = 0.028;
const SPREAD = 0.22;
/** The level's own spring: it climbs, goes a little past and settles. */
const CLIMB = 0.008;
const CLIMB_DRAG = 0.12;
/** Below this nothing is seen to move (heights are shares of the box's height). */
const STILL = 0.0004;

export const createSurface = (columns: number, level: number): Surface => ({
  height: new Float32Array(columns), speed: new Float32Array(columns), level, rise: 0,
});

/** A push on the surface around `at` (0 left, 1 right): `force` downward, `width` as a share of the surface. */
export function push(surface: Surface, at: number, force: number, width: number): void {
  const n = surface.speed.length;
  const middle = at * (n - 1);
  const reach = Math.max(1, width * n);
  for (let i = 0; i < n; i++) {
    const away = Math.abs(i - middle) / reach;
    if (away < 1) surface.speed[i] += force * (1 - away * away) ** 2;
  }
}

/** One frame (a 60th of a second) toward `target`. Returns whether anything is still moving. */
export function stepSurface(surface: Surface, target: number): boolean {
  const { height, speed } = surface;
  const n = height.length;
  let moving = false;
  for (let i = 0; i < n; i++) {
    const beside = (height[i - 1] ?? height[i]) + (height[i + 1] ?? height[i]) - 2 * height[i];
    speed[i] += SPREAD * beside - SPRING * height[i] - DRAG * speed[i];
  }
  for (let i = 0; i < n; i++) {
    height[i] += speed[i];
    if (Math.abs(height[i]) > STILL || Math.abs(speed[i]) > STILL) moving = true;
  }
  surface.rise += CLIMB * (target - surface.level) - CLIMB_DRAG * surface.rise;
  surface.level += surface.rise;
  if (Math.abs(target - surface.level) > STILL || Math.abs(surface.rise) > STILL) moving = true;
  else { surface.level = target; surface.rise = 0; }
  if (!moving) { height.fill(0); speed.fill(0); }
  return moving;
}
