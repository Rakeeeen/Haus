import type { Field, Random } from '@/ui/snow/snowField';

/** The snow lying along the bottom of the screen: how many cells high it stands in each column. */
export type Pile = number[];

export const emptyPile = ({ cols }: Field): Pile => new Array(cols).fill(0);

/** A flake comes to rest at `col`, rolling to a lower neighbour first. Nothing stops it growing short of `highest`, the screen. */
export function settle(pile: Pile, col: number, random: Random, highest: number): void {
  const near = [col, col - 1, col + 1].filter((c) => c >= 0 && c < pile.length);
  const lowest = near.reduce((best, c) => (pile[c] < pile[best] || (pile[c] === pile[best] && random() < 0.3) ? c : best), col);
  if (pile[lowest] < highest) pile[lowest] += 1;
}

/** `flakes` more snow, fallen anywhere. */
export function heap(pile: Pile, flakes: number, random: Random, highest: number): void {
  for (let i = 0; i < flakes; i++) settle(pile, Math.floor(random() * pile.length), random, highest);
}

/** A little of it goes: a few columns lose a cell. */
export function melt(pile: Pile, random: Random): void {
  for (let i = 0; i < Math.ceil(pile.length / 12); i++) {
    const col = Math.floor(random() * pile.length);
    if (pile[col] > 0) pile[col] -= 1;
  }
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
