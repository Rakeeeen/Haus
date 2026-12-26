import type { Field, Random } from '@/ui/snow/snowField';

/** The snow lying along the bottom of the screen: how many cells high it stands in each column. */
export type Pile = number[];

export const emptyPile = ({ cols }: Field): Pile => new Array(cols).fill(0);

/** How long it takes the snow to lie as deep as it ever will (ms). */
export const FILL_MS = 3 * 60 * 60 * 1000;

/** The pile's shape across the screen, as a share of the limit: long drifts with smaller humps on them, never a level line. */
const driftAt = (col: number): number =>
  Math.min(1, 0.74 + 0.22 * Math.sin(col / 11) + 0.14 * Math.sin(col / 4.3 + 2) + 0.12 * Math.sin(col / 31 + 1));

/** Where the drift is at least this much of its height, the first snow to fall already lies. */
const CREST = 0.85;

/**
 * How high column `col` may stand after `snowed` ms of it, where `limit` cells is as high as the snow ever gets: the crests
 * of the drifts get there in FILL_MS, the hollows between them stay low. It shows first on the crests, in patches.
 */
export function depthAt(col: number, limit: number, snowed: number): number {
  if (!limit) return 0;
  const drift = driftAt(col);
  const first = snowed > 0 && drift >= CREST ? 1 : 0;
  return Math.max(first, Math.round(Math.min(1, snowed / FILL_MS) * limit * drift));
}

/** The highest each column may stand just now. */
export type Highest = (col: number) => number;

/** A flake comes to rest at `col`, rolling to a lower neighbour first; where the snow is as high as it may be, it is gone. */
export function settle(pile: Pile, col: number, random: Random, highest: Highest): void {
  const near = [col, col - 1, col + 1].filter((c) => c >= 0 && c < pile.length);
  const lowest = near.reduce((best, c) => (pile[c] < pile[best] || (pile[c] === pile[best] && random() < 0.3) ? c : best), col);
  if (pile[lowest] < highest(lowest)) pile[lowest] += 1;
}

/** How long the deepest pile takes to melt away once it stops snowing (ms). */
export const MELT_MS = 3 * 60 * 1000;

/** `cells` of the pile melt, one at a time wherever it lies, each off the top of its own drift: it sinks evenly, no teeth. */
export function melt(pile: Pile, cells: number, random: Random): void {
  const lying = pile.flatMap((high, col) => (high > 0 ? [col] : []));
  for (let i = 0; i < cells && lying.length; i++) {
    let col = lying[Math.floor(random() * lying.length)];
    while (pile[col + 1] > pile[col]) col += 1;
    while (pile[col - 1] > pile[col]) col -= 1;
    pile[col] -= 1;
    if (pile[col] <= 0) lying.splice(lying.indexOf(col), 1);
  }
}

/** `flakes` more snow, fallen anywhere. */
export function heap(pile: Pile, flakes: number, random: Random, highest: Highest): void {
  for (let i = 0; i < flakes; i++) settle(pile, Math.floor(random() * pile.length), random, highest);
}

/**
 * Something passes through at (`col`, `row`), `reach` cells around: what stands higher than it there is knocked off.
 * Returns the cells that flew, to be drawn scattering.
 */
export function sweep(pile: Pile, rows: number, col: number, row: number, reach: number): Array<{ col: number; row: number }> {
  const flown: Array<{ col: number; row: number }> = [];
  for (let c = Math.max(0, col - reach); c <= Math.min(pile.length - 1, col + reach); c++) {
    const keep = Math.max(0, rows - row - Math.round(Math.sqrt(reach * reach - (c - col) ** 2)));
    for (let h = keep; h < pile[c]; h++) flown.push({ col: c, row: rows - h - 1 });
    pile[c] = Math.min(pile[c], keep);
  }
  return flown;
}
