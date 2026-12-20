import { levelForShare } from '@/domain/waterSurface';
import type { SketchIcon } from '@/ui/sketchIcons.data';

/** A bowl's water, in the drawing's own units (scripts/illustrations/shapes.py): a wave running well past both sides. */
const LEFT = -200;
const RIGHT = 1200;
const FLOOR = 1000;
/** A standing swell, as a share of the water's height, so still water still reads as water. */
const SWELL = 0.018;

type Water = NonNullable<SketchIcon['water']>;

/** Where the water stands in the bowl for `share` of the goal, as a share of its height from the top. */
export const bowlLevel = (water: Water, share: number): number => levelForShare(water.widths, share);

/**
 * The water's outline for a surface at `level`, its columns moved by `height` (both shares of the water's height).
 * `lag` sets the swell off, and how much of the movement it takes, so a second sheet can ride behind the first.
 */
export function waterPath(water: Water, level: number, height: ArrayLike<number>, lag = 0): string {
  const span = water.bottom - water.top;
  const n = height.length;
  let d = `M${LEFT} ${FLOOR}`;
  for (let i = 0; i < n; i++) {
    const at = i / (n - 1);
    const moved = height[i] * (lag ? -1.4 : 1) + Math.sin(at * Math.PI * 7 + lag) * SWELL;
    d += `L${Math.round(LEFT + at * (RIGHT - LEFT))} ${(water.top + (level + moved) * span).toFixed(1)}`;
  }
  return `${d}L${RIGHT} ${FLOOR}Z`;
}
