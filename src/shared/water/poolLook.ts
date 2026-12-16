import { parseColor, type Rgb } from '@/lib/cssColor';
import type { PoolLook } from '@/shared/water/paintPool';

const FALLBACK: Rgb = [128, 128, 128];

/**
 * The pool's colours, read from the theme on `el` (global.css, "Water's pool"). By day it is the theme's water with the
 * rings in ink; after Maghrib it is night water in either theme, the rings gone silver and the new moon on it.
 */
export function readPoolLook(el: Element, night: boolean): PoolLook {
  const style = getComputedStyle(el);
  const colour = (name: string) => parseColor(style.getPropertyValue(name)) ?? FALLBACK;
  if (night) {
    return {
      water: colour('--pool-night-water'), sky: colour('--pool-night-sky'), deep: [0, 0, 0],
      ring: colour('--pool-night-ring'), ringShare: 0.7, moon: colour('--pool-moon'),
    };
  }
  return {
    water: colour('--pool-water'), sky: colour('--pool-sky'), deep: colour('--pool-deep'),
    ring: parseColor(style.color) ?? FALLBACK, ringShare: 0.9, moon: null,
  };
}
