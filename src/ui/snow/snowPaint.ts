import type { Scene } from '@/ui/snow/snowScene';

/** A grid cell, and the two sizes a flake comes in, in CSS pixels. */
export const CELL = 8;
const SMALL = 2;
const BIG = 3;

/** The flakes in the air, behind the page's content. */
export function paintSnow(ctx: CanvasRenderingContext2D, { flakes }: Scene, colour: string): void {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = colour;
  for (const { col, row, big } of flakes) {
    // The small ones are the far ones: fainter.
    ctx.globalAlpha = big ? 1 : 0.65;
    const size = big ? BIG : SMALL;
    ctx.fillRect(Math.round(col) * CELL, Math.round(row) * CELL + CELL - size, size, size);
  }
}
