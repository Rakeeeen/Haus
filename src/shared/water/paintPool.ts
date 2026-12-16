import type { Rgb } from '@/lib/cssColor';
import type { Pool } from '@/domain/waterPool';
import { measureSlopes, slopeAt } from '@/shared/water/poolSlope';
import { GLINT, HALF, LIGHT, MOON_GLOW, MOON_GLOW_SHARE, REFRACT, SHADE, SKY_SHARE, TILT, WALL, WALL_SHADE } from '@/shared/water/poolOptics';

/** The colours the pool is drawn in, from the theme (shared/water/poolLook.ts). */
export interface PoolLook {
  /** The water itself, what its surface reflects, and the dark it goes to at the wall. */
  water: Rgb;
  sky: Rgb;
  deep: Rgb;
  /** The rings on the floor, and how strongly they show. */
  ring: Rgb;
  ringShare: number;
  /** After Maghrib, the new moon in the middle of the water. */
  moon: Rgb | null;
}

/**
 * A fixed shade from -1 to 1 for each pixel, the same every frame. Dark water spreads its light over very few of the screen's
 * shades, which then show as steps across the pool; scattering each pixel by up to a shade either way blends them back into
 * one smooth fall of light.
 */
const grain = (x: number, y: number) => {
  const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return (h - Math.floor(h)) * 2 - 1;
};
const clamp01 = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value);
const slope: [number, number] = [0, 0];

/**
 * Paints the water into `out` (a square canvas's RGBA pixels, `width` on a side), the way it looks from above: the sky's light
 * on it bent wherever the surface slopes, light catching each wave's face, the wall's shadow, and at night the moon's glow. It is
 * all soft, so it is painted small and scaled up, a little past the circle; the round edge is cut and the sharp lines on it
 * (rings, moon, rim) are drawn over it at full size (drawPoolLines.ts).
 */
export function paintPool(out: Uint8ClampedArray, width: number, pool: Pool, look: PoolLook): void {
  measureSlopes(pool);
  const half = width / 2;
  const { water, sky, deep, moon } = look;
  for (let py = 0; py < width; py++) {
    for (let px = 0; px < width; px++) {
      const o = (py * width + px) * 4;
      const ux = (px + 0.5) / width;
      const uy = (py + 0.5) / width;
      const edge = (1 - Math.hypot(ux - 0.5, uy - 0.5) * 2) * half + 0.5;
      // A little past the circle too: the canvas cuts the round edge itself, sharp at full size (useWaterPool).
      if (edge <= -2) {
        out[o + 3] = 0;
        continue;
      }
      const [gx, gy] = slopeAt(ux, uy, slope);
      const qx = ux + gx * REFRACT, qy = uy + gy * REFRACT;
      const qr = Math.hypot(qx - 0.5, qy - 0.5) * 2;
      let r = water[0], g = water[1], b = water[2];
      const lit = clamp01(1 - (qx + qy)) ** 2 * SKY_SHARE;
      r += (sky[0] - r) * lit; g += (sky[1] - g) * lit; b += (sky[2] - b) * lit;
      const wall = clamp01((qr - 1 + WALL) / WALL);
      const dark = wall * wall * WALL_SHADE;
      r += (deep[0] - r) * dark; g += (deep[1] - g) * dark; b += (deep[2] - b) * dark;
      if (moon) {
        const near = Math.max(0, 1 - Math.hypot(qx - 0.5, qy - 0.5) / MOON_GLOW);
        const glow = near * near * near * MOON_GLOW_SHARE;
        r += (moon[0] - r) * glow; g += (moon[1] - g) * glow; b += (moon[2] - b) * glow;
      }
      // Light on the surface: faces turned to it brighten, faces turned away darken, and the steepest catch a glint.
      const nx = -gx * TILT, ny = -gy * TILT;
      const length = Math.sqrt(nx * nx + ny * ny + 1);
      const turn = ((nx * LIGHT[0] + ny * LIGHT[1] + LIGHT[2]) / length - LIGHT[2]) * SHADE * 255;
      let shine = Math.max(0, (nx * HALF[0] + ny * HALF[1] + HALF[2]) / length);
      shine *= shine; shine *= shine; shine *= shine; shine *= shine; shine *= shine; shine *= shine; // to the 64th
      const glint = shine * GLINT;
      const dither = grain(px, py);
      out[o] = r + turn + (sky[0] - r) * glint + dither;
      out[o + 1] = g + turn + (sky[1] - g) * glint + dither;
      out[o + 2] = b + turn + (sky[2] - b) * glint + dither;
      out[o + 3] = 255;
    }
  }
}
