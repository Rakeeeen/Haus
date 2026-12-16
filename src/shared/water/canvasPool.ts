import { paintPool } from '@/shared/water/paintPool';
import { drawPoolLines } from '@/shared/water/drawPoolLines';
import type { PoolRenderer } from '@/shared/water/poolRenderer';

/** The water is painted at most this many pixels on a side here, then enlarged: the processor can't keep up at full size. */
const WATER_PIXELS = 360;

/**
 * The pool drawn on the processor, where the browser has no WebGL 2: the soft water painted small and enlarged, cut round
 * and the sharp lines drawn over it at full size. Less sharp than glPool.ts on a dense screen, which is why it is only the
 * fallback. Null if the canvas has no 2D context.
 */
export function createCanvasPool(canvas: HTMLCanvasElement): PoolRenderer | null {
  const ctx = canvas.getContext('2d');
  const water = document.createElement('canvas');
  const waterCtx = water.getContext('2d');
  if (!ctx || !waterCtx) return null;
  let image: ImageData | null = null;
  return {
    size(side) {
      water.width = water.height = Math.min(WATER_PIXELS, side);
      image = waterCtx.createImageData(water.width, water.width);
    },
    draw(pool, rings, look, line) {
      if (!image) return;
      paintPool(image.data, image.width, pool, look);
      waterCtx.putImageData(image, 0, 0);
      const side = canvas.width;
      ctx.clearRect(0, 0, side, side);
      ctx.imageSmoothingQuality = 'high';
      ctx.save();
      ctx.beginPath();
      ctx.arc(side / 2, side / 2, side / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(water, 0, 0, side, side);
      ctx.restore();
      drawPoolLines(ctx, side, rings, look, line);
    },
    dispose() {},
  };
}
