import { fallSpeed, gatheringSpeed } from '@/ui/rain/rainPhysics';
import { PIXELS_PER_METRE, toPixels } from '@/ui/rain/rainDrops';
import { DRIP_MM } from '@/ui/rain/rainDrips';
import type { Scene } from '@/ui/rain/rainScene';

/**
 * What the scene looks like, as strokes: every drop, bead and drip is a line with round ends from its tail to its head,
 * as an eye or a camera sees it: a thin smear as long as the drop travels in one exposure, fading behind it.
 */

/** Numbers to a stroke: head x, y, tail x, y, width, strength. */
export const STROKE = 6;

/** How long the eye gathers light for (s): it sets how long a smear is. */
const EXPOSURE = 1 / 55;

interface Moving { x: number; y: number; vx: number; vy: number; mm: number; depth: number }

const width = (mm: number, depth: number): number => Math.max(0.8, (mm * PIXELS_PER_METRE * 1.3) / 1000 / depth);
const strength = (mm: number, depth: number): number => Math.min(1, (0.85 + mm / 5) / depth ** 0.6);

function put(out: Float32Array, at: number, { x, y, vx, vy, mm, depth }: Moving): number {
  const smear = toPixels(1, depth) * EXPOSURE;
  out.set([x, y, x - vx * smear, y - vy * smear, width(mm, depth), strength(mm, depth)], at);
  return at + STROKE;
}

/** A thrown bead is seen sharper than a falling drop: it is slow at the top of its arc, where it would otherwise vanish. */
function putBead(out: Float32Array, at: number, bead: Moving): number {
  const end = put(out, at, bead);
  out[at + 4] = Math.max(1.4, out[at + 4]);
  out[at + 5] = 1;
  return end;
}

export const strokeCount = ({ drops, spray, drips }: Scene): number => drops.length + spray.length + drips.length;

/** Writes the scene's strokes into `out`, which has room for `strokeCount` of them; returns how many. */
export function writeStrokes(scene: Scene, out: Float32Array): number {
  let at = 0;
  for (const drop of scene.drops) at = put(out, at, drop);
  for (const bead of scene.spray) at = putBead(out, at, bead);
  for (const { x, y, full, falling } of scene.drips) {
    if (full < 1) {
      // Hanging: a bead that sags lower as it fills.
      const size = 3.5 * Math.cbrt(full);
      out.set([x, y + size * 0.9, x, y + size * 0.3, size, 0.9], at);
      at += STROKE;
    } else at = put(out, at, { x, y, vx: 0, vy: Math.min(gatheringSpeed(DRIP_MM, falling), fallSpeed(DRIP_MM)), mm: DRIP_MM, depth: 1 });
  }
  return at / STROKE;
}
