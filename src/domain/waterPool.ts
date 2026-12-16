/**
 * Water's pool: a round basin whose surface moves by the wave equation, and on its floor one ring for each glass of the day.
 *
 * The surface is a height field moved by the wave equation: each cell is pulled toward its eight neighbours (the weights that
 * pull the same way in every direction, so a ring stays round on a square grid), a little damped. Waves spread at under half a
 * cell a step, lose height as they widen, and come back off the basin's wall softened, as water does. The rings sit on springs: a new glass lands in the middle, its ring
 * opens there, and every older ring is pushed out one place, each when the wave reaches it.
 *
 * Pure (no clock, no DOM): the buffers are changed in place for speed. shared/water draws it.
 */

export interface Pool {
  /** Cells on a side. */
  readonly size: number;
  height: Float32Array;
  velocity: Float32Array;
  /** 1 for a cell inside the basin. Cells outside stay flat, which makes the wall. */
  readonly inside: Uint8Array;
  /** What each cell keeps of its motion beyond the water's own damping: less near the wall, which takes the edge off what comes back. */
  readonly keep: Float32Array;
}

/** How far a wave travels in one step, in cells. Under the scheme's limit (about 0.6), so it stays steady. */
const CELLS_PER_STEP = 0.45;
const PULL = CELLS_PER_STEP * CELLS_PER_STEP;
/** The band along the wall that takes a wave in as it arrives, in cells, and how much it takes at the wall: a ripple fades out
 * there, as on a pond, instead of bouncing back across the water. */
const WALL_BAND = 16;
const WALL_TAKES = 0.14;

export function createPool(size: number): Pool {
  const inside = new Uint8Array(size * size);
  const keep = new Float32Array(size * size);
  const middle = (size - 1) / 2;
  const radius = size / 2 - 1.5;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const toWall = radius - Math.hypot(x - middle, y - middle);
      inside[y * size + x] = toWall > 0 ? 1 : 0;
      const band = Math.max(0, 1 - toWall / WALL_BAND);
      keep[y * size + x] = 1 - WALL_TAKES * band * band;
    }
  }
  return { size, height: new Float32Array(size * size), velocity: new Float32Array(size * size), inside, keep };
}

/**
 * A drop landing at (x, y), given as shares of the basin (0.5, 0.5 is its middle): a smooth dent `depth` deep and `radius`
 * cells wide. It starts at rest and springs back.
 */
export function dropInto(pool: Pool, x: number, y: number, depth: number, radius: number): void {
  const { size, height, inside } = pool;
  const cx = x * (size - 1);
  const cy = y * (size - 1);
  const reach = Math.ceil(radius);
  for (let j = Math.max(1, Math.floor(cy - reach)); j <= Math.min(size - 2, Math.ceil(cy + reach)); j++) {
    for (let i = Math.max(1, Math.floor(cx - reach)); i <= Math.min(size - 2, Math.ceil(cx + reach)); i++) {
      const k = j * size + i;
      const d = Math.hypot(i - cx, j - cy) / radius;
      if (!inside[k] || d >= 1) continue;
      height[k] -= depth * (1 - d * d) ** 2;
    }
  }
}

/**
 * One step of the surface. `damping` is what a wave keeps of its motion each step (0.996 rings on for a couple of seconds).
 * Returns the tallest height left, so the caller knows when the water is still.
 */
export function stepPool(pool: Pool, damping: number): number {
  const { size: n, height: h, velocity: v, inside, keep } = pool;
  for (let y = 1; y < n - 1; y++) {
    for (let x = 1; x < n - 1; x++) {
      const i = y * n + x;
      if (!inside[i]) continue;
      const sides = h[i - 1] + h[i + 1] + h[i - n] + h[i + n];
      const corners = h[i - n - 1] + h[i - n + 1] + h[i + n - 1] + h[i + n + 1];
      const pull = (4 * sides + corners - 20 * h[i]) / 6;
      v[i] = (v[i] + PULL * pull) * damping * keep[i];
    }
  }
  let peak = 0;
  for (let i = 0; i < n * n; i++) {
    if (!inside[i]) continue;
    h[i] += v[i];
    const tall = h[i] < 0 ? -h[i] : h[i];
    if (tall > peak) peak = tall;
  }
  return peak;
}

/** Below this the surface is drawn flat and left alone. */
export const STILL = 0.02;

/** How fast a wave crosses the basin, in basin radii a second, at `stepsPerSecond`. */
export function waveSpeed(size: number, stepsPerSecond: number): number {
  // (the speed of the scheme's long waves; ripples run at it too, give or take)
  return (CELLS_PER_STEP * stepsPerSecond) / (size / 2);
}

// ── Rings ──────────────────────────────────────────────────────────────────────────────

export interface Ring {
  /** Where it is now, and where it is going, as shares of the basin's radius (0 is the middle, 1 the wall). */
  radius: number;
  target: number;
  speed: number;
  /** Seconds before it starts for its target: the time the wave takes to reach it. */
  wait: number;
}

/** The latest glass's ring rests here (room inside it for the drop, and at night the moon), the goal's last one here: a day at
 * its goal fills the basin. */
const FIRST = 0.22;
const LAST = 0.86;

/** Where ring `index` rests (0 is the latest glass), with `count` glasses against `goal`. Past the goal they close up. */
export function ringPlace(index: number, count: number, goal: number): number {
  const span = Math.max(goal, count) - 1;
  return span <= 0 ? FIRST : FIRST + (index * (LAST - FIRST)) / span;
}

/** The rings of `count` glasses, each at rest in its place. */
export function restingRings(count: number, goal: number): Ring[] {
  return Array.from({ length: Math.max(0, count) }, (_, i) => {
    const place = ringPlace(i, count, goal);
    return { radius: place, target: place, speed: 0, wait: 0 };
  });
}

/**
 * The rings after the count changes to `count`. New glasses open new rings in the middle and push the older ones out, each
 * starting when the wave gets to it (`speed` is the wave's, from `waveSpeed`); a glass taken back takes the latest ring away
 * and the rest close in at once.
 */
export function moveRings(rings: readonly Ring[], count: number, goal: number, speed: number): Ring[] {
  const added = Math.max(0, count) - rings.length;
  const next = added > 0
    ? [...Array.from({ length: added }, () => ({ radius: 0, target: 0, speed: 0, wait: 0 })), ...rings.map((r) => ({ ...r, wait: r.radius / speed }))]
    : rings.slice(-added).map((r) => ({ ...r, wait: 0 }));
  return next.map((r, i) => ({ ...r, target: ringPlace(i, next.length, goal) }));
}

/**
 * How stiff the rings' springs are and how much of their swing is kept: a ring is carried out by the water and glides to its
 * place, past it a little, and settles. Looser than this (it was 0.32) and each ring shook back and forth like a spring toy.
 */
const STIFFNESS = 55;
const DAMPING_RATIO = 0.62;

/**
 * The surface and the rings between two steps, `t` of the way (0–1) from `before` to now, written into `out`: a screen frame
 * rarely falls on a step (180 a second against 60 or 120 frames), and drawing the last step as it is moves the water by one
 * step on one frame and two on the next, which reads as a low frame rate.
 */
export function blendSurface(out: Float32Array, before: Float32Array, now: Float32Array, t: number): void {
  for (let i = 0; i < now.length; i++) out[i] = before[i] + (now[i] - before[i]) * t;
}

/** The rings `t` of the way from their radii one step ago (`before`, by index) to now; a ring that wasn't there is drawn where it is. */
export function blendRings(rings: readonly Ring[], before: readonly number[], t: number): Ring[] {
  return rings.map((ring, i) => (i < before.length ? { ...ring, radius: before[i] + (ring.radius - before[i]) * t } : ring));
}

/** Moves the rings `dt` seconds along their springs. Returns whether any is still moving. */
export function stepRings(rings: Ring[], dt: number): boolean {
  const damping = 2 * Math.sqrt(STIFFNESS) * DAMPING_RATIO;
  let moving = false;
  for (const ring of rings) {
    if (ring.wait > 0) {
      ring.wait = Math.max(0, ring.wait - dt);
      moving = true;
      continue;
    }
    ring.speed += (STIFFNESS * (ring.target - ring.radius) - damping * ring.speed) * dt;
    ring.radius += ring.speed * dt;
    if (Math.abs(ring.target - ring.radius) > 1e-4 || Math.abs(ring.speed) > 1e-4) moving = true;
    else {
      ring.radius = ring.target;
      ring.speed = 0;
    }
  }
  return moving;
}
