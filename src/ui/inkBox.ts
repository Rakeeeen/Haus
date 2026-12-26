import type { SketchIcon } from '@/ui/sketchIcons.data';

/** The part of the 1000-unit canvas a drawing actually marks. */
export interface InkBox { x0: number; y0: number; x1: number; y1: number }

/**
 * The box round everything a drawing draws, its moving parts included, read from the numbers of its paths (all absolute, in
 * pairs). Control points can stand a hair outside the line itself, which is as close as fitting an icon to a title needs.
 */
export function inkBox(drawing: SketchIcon): InkBox {
  const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const frames = [...drawing.frames, ...Object.values(drawing.parts).flat()];
  for (const path of frames.flat(3)) {
    const numbers = path?.match(/-?\d+(\.\d+)?/g) ?? [];
    for (let i = 0; i + 1 < numbers.length; i += 2) {
      const x = Number(numbers[i]);
      const y = Number(numbers[i + 1]);
      box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x);
      box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y);
    }
  }
  return box;
}
