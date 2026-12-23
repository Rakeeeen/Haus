import type { Scene } from '@/ui/snow/snowScene';

/** A grid cell, and the two sizes a flake comes in, in CSS pixels. */
export const CELL = 8;
const SMALL = 2;
const BIG = 3;

/** Draws the scene; `ground` (0 to 1) is how much of what lies at the bottom shows. */
export function paint(ctx: CanvasRenderingContext2D, scene: Scene, colour: string, height: number, ground: number): void {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = colour;
  const dot = (col: number, row: number, size: number, alpha: number) => {
    ctx.globalAlpha = alpha;
    ctx.fillRect(Math.round(col) * CELL, Math.round(row) * CELL + CELL - size, size, size);
  };
  // The small flakes are the far ones: fainter.
  for (const { col, row, big } of scene.flakes) dot(col, row, big ? BIG : SMALL, big ? 1 : 0.65);
  for (const bit of scene.bits) dot(bit.x, bit.y, SMALL, Math.min(1, bit.life * 2));
  if (ground <= 0) return;
  // The pile is the same dots, standing on the bottom edge: its surface bright, what is under it faint.
  scene.pile.forEach((high, col) => {
    for (let h = 0; h < high; h++) {
      ctx.globalAlpha = ground * (h === high - 1 ? 0.9 : 0.4);
      ctx.fillRect(col * CELL + 2, height - (h + 1) * CELL + 2, h === high - 1 ? BIG : SMALL, h === high - 1 ? BIG : SMALL);
    }
  });
}
