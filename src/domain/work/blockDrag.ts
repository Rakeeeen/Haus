/** The geometry of picking blocks with a rectangle and dragging them, apart from any screen. */

export interface Box { left: number; top: number; right: number; bottom: number }
export interface Point { x: number; y: number }

/** The rectangle stretched from where the press began to where the pointer is, whichever way it went. */
export const boxBetween = (a: Point, b: Point): Box => ({ left: Math.min(a.x, b.x), top: Math.min(a.y, b.y), right: Math.max(a.x, b.x), bottom: Math.max(a.y, b.y) });

/** Which of the blocks the rectangle touches. As in a finder's selection, the smallest overlap counts. */
export const touching = (area: Box, blocks: readonly Box[]): number[] =>
  blocks.flatMap((b, i) => (area.left <= b.right && area.right >= b.left && area.top <= b.bottom && area.bottom >= b.top ? [i] : []));

/** Between which two blocks a drop at height `y` would land: 0 is above the first, `blocks.length` below the last. */
export function gapAt(y: number, blocks: readonly Box[]): number {
  const at = blocks.findIndex((b) => y < (b.top + b.bottom) / 2);
  return at === -1 ? blocks.length : at;
}

/** The items with the picked ones taken out and put back together at `gap` (counted before anything moved). */
export function reorder<T>(items: readonly T[], picked: ReadonlySet<number>, gap: number): T[] {
  const stay = (from: number, to: number) => items.slice(from, to).filter((_item, i) => !picked.has(from + i));
  return [...stay(0, gap), ...items.filter((_item, i) => picked.has(i)), ...stay(gap, items.length)];
}

/** How near the window's top or foot the pointer starts to scroll the page, and how fast at the very edge. */
const EDGE = 80;
const SPEED = 18;

/** Pixels to scroll this frame while dragging with the pointer at height `y` of a window `height` tall. */
export function edgeScroll(y: number, height: number): number {
  if (y < EDGE) return -Math.ceil(SPEED * Math.min(1, (EDGE - y) / EDGE));
  if (y > height - EDGE) return Math.ceil(SPEED * Math.min(1, (y - (height - EDGE)) / EDGE));
  return 0;
}
