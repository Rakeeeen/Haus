import type { Organ } from '@/domain/health/body';
import type { Curve } from '@/shared/health/curve';
import type { Canvas } from '@/shared/health/Vessels';

/** Where everything stands on the Health card's drawing: a wide canvas on a screen, a taller one on a phone, for its heart. */
export interface Layout {
  canvas: Canvas;
  heart: { x: number; y: number; size: number };
  discs: Record<Organ, readonly [number, number]>;
  /** The one vessel, cut at each disc: from it to the next, and from the last into the heart. */
  line: { organ: Organ; curve: Curve; drops: number }[];
}

/** Along the foot from the far end toward the heart, which is on the left: right to left. */
export const ROW: readonly Organ[] = ['water', 'move', 'sleep', 'food'];
/** Where on the heart's own 1000-unit drawing the line meets the others' level, and how far in from its right side it ends. */
const LEVEL = 640;
const INSIDE = 530;
/** How much of the heart's own drawing is blank at its left: it is drawn over the card's edge by that, so the heart stands
 *  under the card's icon, as far in as it is. */
const BLANK = 0.2;

type Point = readonly [number, number];
const straight = (a: Point, b: Point): Curve => [a, [a[0] + (b[0] - a[0]) / 3, a[1]], [a[0] + ((b[0] - a[0]) * 2) / 3, b[1]], b];
const dropsFor = ([a, , , b]: Curve): number => Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 40));

/** The heart stands on the discs' own line, facing them, and the line runs level into it. `first` is from the far right. */
function layout(canvas: Canvas, size: number, first: number, step: number): Layout {
  const foot = canvas.height - size * 0.4;
  const heart = { x: -size * BLANK, y: foot - (size * LEVEL) / 1000, size };
  const inside: Point = [heart.x + (size * INSIDE) / 1000, foot];
  const discs = {} as Record<Organ, Point>;
  ROW.forEach((organ, i) => { discs[organ] = [canvas.width - first - i * step, foot]; });
  const line = ROW.map((organ, i) => {
    const curve = straight(discs[organ], ROW[i + 1] ? discs[ROW[i + 1]] : inside);
    return { organ, curve, drops: dropsFor(curve) };
  });
  return { canvas, heart, discs, line };
}

const WIDE = layout({ width: 1100, height: 200 }, 190, 60, 205);
const TALL = layout({ width: 440, height: 230 }, 200, 30, 74);

export const layoutFor = (phone: boolean): Layout => (phone ? TALL : WIDE);
