import type { Pool } from '@/domain/waterPool';

let slopeX = new Float32Array(0);
let slopeY = new Float32Array(0);
let cells = 0;

/** Measures the surface's slope at every cell, from the heights around it, for `slopeAt` to read until the next measure. */
export function measureSlopes(pool: Pool): void {
  const { size: n, height: h } = pool;
  if (slopeX.length !== n * n) {
    slopeX = new Float32Array(n * n);
    slopeY = new Float32Array(n * n);
  }
  cells = n;
  for (let y = 1; y < n - 1; y++) {
    for (let x = 1; x < n - 1; x++) {
      const i = y * n + x;
      slopeX[i] = (h[i + 1] - h[i - 1]) / 2;
      slopeY[i] = (h[i + n] - h[i - n]) / 2;
    }
  }
}

/** The slope at (u, v), shares of the basin (0.5, 0.5 is its middle), between the four cells around it. Writes into `out`. */
export function slopeAt(u: number, v: number, out: [number, number]): [number, number] {
  const n = cells;
  const sx = Math.min(n - 1.001, Math.max(0, u * (n - 1)));
  const sy = Math.min(n - 1.001, Math.max(0, v * (n - 1)));
  const ix = sx | 0, iy = sy | 0;
  const fx = sx - ix, fy = sy - iy;
  const k = iy * n + ix;
  out[0] = (slopeX[k] * (1 - fx) + slopeX[k + 1] * fx) * (1 - fy) + (slopeX[k + n] * (1 - fx) + slopeX[k + n + 1] * fx) * fy;
  out[1] = (slopeY[k] * (1 - fx) + slopeY[k + 1] * fx) * (1 - fy) + (slopeY[k + n] * (1 - fx) + slopeY[k + n + 1] * fx) * fy;
  return out;
}
