type Point = readonly [number, number];
/** A vessel as one cubic curve, from where its blood comes to where it goes. */
export type Curve = readonly [Point, Point, Point, Point];

/** A point of the heart's own 1000-unit drawing, on a canvas where the heart is `size` wide at `x`, `y`. */
export const heartPoint = (heart: { x: number; y: number; size: number }, u: number, v: number): Point => [heart.x + (u * heart.size) / 1000, heart.y + (v * heart.size) / 1000];

export const pathOf = ([a, b, c, d]: Curve): string => `M${a[0]},${a[1]} C${b[0]},${b[1]} ${c[0]},${c[1]} ${d[0]},${d[1]}`;

/** A place along a vessel, 0 at its start and 1 at its end. */
export function pointOn([a, b, c, d]: Curve, t: number): Point {
  const u = 1 - t;
  const at = (i: 0 | 1) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i];
  return [at(0), at(1)];
}
