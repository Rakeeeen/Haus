import type { Ink } from '@/ui/rain/rainPaint';

/** A computed CSS colour (`rgb(1, 2, 3)` or `rgba(1, 2, 3, 0.5)`) as the shader takes it. */
export function inkOf(colour: string): Ink {
  const [r = 0, g = 0, b = 0, a = 1] = (colour.match(/[\d.]+/g) ?? []).map(Number);
  return [r / 255, g / 255, b / 255, a];
}
