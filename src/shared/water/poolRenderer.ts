import type { Pool, Ring } from '@/domain/waterPool';
import type { PoolLook } from '@/shared/water/paintPool';

/**
 * Something that draws the pool on a canvas: on the graphics card (glPool.ts) or, where there is none, on the processor
 * (canvasPool.ts). `size` is called when the canvas's pixel size changes; `line` is a ring's width in the canvas's pixels.
 */
export interface PoolRenderer {
  size(side: number): void;
  draw(pool: Pool, rings: readonly Ring[], look: PoolLook, line: number): void;
  dispose(): void;
}
