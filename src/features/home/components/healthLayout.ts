import type { Organ } from '@/domain/health/body';
import type { Curve } from '@/shared/health/curve';
import type { Canvas } from '@/shared/health/Vessels';

/** Where everything stands on the Health card's drawing: a wide canvas on a screen, a narrower one on a phone. */
export interface Layout {
  canvas: Canvas;
  heart: { x: number; y: number; size: number };
  discs: Record<Organ, readonly [number, number]>;
  /** The one vessel, cut at each disc: from it to the next, and from the last into the heart. */
  line: { organ: Organ; curve: Curve; drops: number }[];
}

/** Left to right along the foot; the last stands next to the heart. */
export const ROW: readonly Organ[] = ['water', 'move', 'sleep', 'food'];
/** Where on the heart's own 1000-unit drawing the line meets the others' level, and where inside it the line ends. */
const LEVEL = 640;
const INSIDE = 470;

type Point = readonly [number, number];
const straight = (a: Point, b: Point): Curve => [a, [a[0] + (b[0] - a[0]) / 3, a[1]], [a[0] + ((b[0] - a[0]) * 2) / 3, b[1]], b];
const dropsFor = ([a, , , b]: Curve): number => Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 40));

/** The heart stands on the discs' own line, facing them, and the line runs level into it. */
function layout(canvas: Canvas, size: number, first: number, step: number): Layout {
  const foot = canvas.height - size * 0.4;
  const heart = { x: canvas.width - size, y: foot - (size * LEVEL) / 1000, size };
  const inside: Point = [heart.x + (size * INSIDE) / 1000, foot];
  const discs = {} as Record<Organ, Point>;
  ROW.forEach((organ, i) => { discs[organ] = [first + i * step, foot]; });
  const line = ROW.map((organ, i) => {
    const curve = straight(discs[organ], ROW[i + 1] ? discs[ROW[i + 1]] : inside);
    return { organ, curve, drops: dropsFor(curve) };
  });
  return { canvas, heart, discs, line };
}

const WIDE = layout({ width: 1100, height: 200 }, 190, 60, 205);
const TALL = layout({ width: 440, height: 150 }, 130, 36, 84);

export const layoutFor = (phone: boolean): Layout => (phone ? TALL : WIDE);
