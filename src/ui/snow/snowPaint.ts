import type { Scene } from '@/ui/snow/snowScene';

/** A grid cell, and the two sizes a flake comes in, in CSS pixels. */
export const CELL = 8;
const SMALL = 2;
const BIG = 3;

const dot = (ctx: CanvasRenderingContext2D, col: number, row: number, size: number) =>
  ctx.fillRect(Math.round(col) * CELL, Math.round(row) * CELL + CELL - size, size, size);

/** The flakes in the air, behind the page's content. */
export function paintAir(ctx: CanvasRenderingContext2D, { flakes }: Scene, colour: string): void {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = colour;
  for (const { col, row, big } of flakes) {
    // The small ones are the far ones: fainter.
    ctx.globalAlpha = big ? 1 : 0.65;
    dot(ctx, col, row, big ? BIG : SMALL);
  }
}

/** One cell's dot, repeated: a whole column of the pile is then one rectangle, however high it stands. */
export function dotTile(colour: string): HTMLCanvasElement {
  const tile = document.createElement('canvas');
  tile.width = tile.height = CELL;
  const ctx = tile.getContext('2d')!;
  ctx.fillStyle = colour;
  ctx.fillRect(2, 2, SMALL, SMALL);
  return tile;
}

export interface GroundInk { colour: string; paper: string; dots: CanvasPattern | null }

/**
 * The pile and what is knocked off it, over the page's content: each column is the page's own paper (so it covers what it
 * buries), a breath of the snow's colour, its dots, and a bright surface. `ground` (0 to 1) is how much of it shows.
 */
export function paintGround(ctx: CanvasRenderingContext2D, { pile, bits }: Scene, ink: GroundInk, height: number, ground: number): void {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const layer = (alpha: number, style: string | CanvasPattern, x: number, y: number, w: number, h: number) => {
    ctx.globalAlpha = alpha * ground;
    ctx.fillStyle = style;
    ctx.fillRect(x, y, w, h);
  };
  pile.forEach((high, col) => {
    if (!high || ground <= 0) return;
    const x = col * CELL, y = height - high * CELL;
    layer(1, ink.paper, x, y, CELL, high * CELL);
    layer(0.12, ink.colour, x, y, CELL, high * CELL);
    if (ink.dots) layer(0.5, ink.dots, x, y, CELL, high * CELL);
    layer(0.9, ink.colour, x + 2, y + 2, BIG, BIG);
  });
  ctx.fillStyle = ink.colour;
  for (const bit of bits) { ctx.globalAlpha = Math.min(1, bit.life * 2); dot(ctx, bit.x, bit.y, SMALL); }
}
