import { fallSpeed, followWind, passingDrop, type Random } from '@/ui/rain/rainPhysics';
import { catchDrop } from '@/ui/rain/rainCatch';
import type { Scene } from '@/ui/rain/rainScene';

/**
 * A drop in the air. `x` and `y` are on the screen (CSS px), `vx` and `vy` in m/s, and `depth` is how far behind the page's
 * glass it is: 1 is the nearest, and twice as deep is half as big and half as fast on the screen.
 */
export interface Drop { x: number; y: number; vx: number; vy: number; mm: number; depth: number }

/** Screen pixels to a metre at depth 1. */
export const PIXELS_PER_METRE = 380;
const NEAREST = 1;
const DEEPEST = 3.5;

export const toPixels = (metres: number, depth: number): number => (metres * PIXELS_PER_METRE) / depth;

/** The wind across the screen, by where on it. */
export type Wind = (x: number) => number;

function newDrop(x: number, wind: Wind, rate: number, random: Random): Drop {
  const mm = passingDrop(rate, random);
  const depth = NEAREST + (DEEPEST - NEAREST) * random();
  return { x, y: -random() * 60, vx: wind(x), vy: fallSpeed(mm), mm, depth };
}

/** Every drop moved on, those that met something or left taken out, and the new ones of this moment added. */
export function fallDrops(scene: Scene, { seconds, wind, rate, births }: { seconds: number; wind: Wind; rate: number; births: number }, random: Random): void {
  let kept = 0;
  for (const drop of scene.drops) {
    const fromY = drop.y;
    drop.vx = followWind(drop.vx, wind(drop.x), drop.vy, seconds);
    drop.x += toPixels(drop.vx, drop.depth) * seconds;
    drop.y += toPixels(drop.vy, drop.depth) * seconds;
    if (catchDrop(scene, drop, fromY, random) || drop.y > scene.height + 60) continue;
    scene.drops[kept++] = drop;
  }
  scene.drops.length = kept;
  if (scene.ramp <= 0) return;
  // A slanting rain comes in from beyond the side it blows from, or that corner would stay dry.
  const lean = wind(scene.width / 2);
  const margin = (Math.abs(lean) / 7) * scene.height;
  const left = lean > 0 ? -margin : 0;
  scene.owed += births * (scene.width + margin) * scene.ramp * seconds;
  for (; scene.owed >= 1; scene.owed -= 1) scene.drops.push(newDrop(left + random() * (scene.width + margin), wind, rate, random));
}
