import React from 'react';
import { squaresPath } from '@/ui/pixelStyle';

// 14×14 grid with the clock's center on the corner shared by the middle four
// cells, so the hub sits dead center.
export const GRID = 14;
const C = GRID / 2;
const FACE_RADIUS = 6.95;
const RIM_FROM = 5.9;
const HOUR_MARKS = new Set(['1,6', '1,7', '12,6', '12,7', '6,1', '7,1', '6,12', '7,12']);

const distFromCenter = (r: number, c: number) => Math.hypot(c + 0.5 - C, r + 0.5 - C);

/** Which squares of the grid, as [row, column], are each of the face's three tones. */
export const FACE_SQUARES = (() => {
  const squares = { face: [] as [number, number][], rim: [] as [number, number][], mark: [] as [number, number][] };
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      const d = distFromCenter(r, c);
      if (d > FACE_RADIUS) continue;
      const tone = d > RIM_FROM ? 'rim' : HOUR_MARKS.has(`${r},${c}`) ? 'mark' : 'face';
      squares[tone].push([r, c]);
    }
  }
  return squares;
})();

// The pixel face is identical for every clock (Focus and the world clocks), so
// it's built once here rather than on every render of every instance.
export const CLOCK_FACE = (() => {
  const tones = {
    face: 'color-mix(in srgb, var(--ink) 16%, var(--paper))',
    rim: 'color-mix(in srgb, var(--ink) 38%, var(--paper))',
    mark: 'color-mix(in srgb, var(--ink) 55%, var(--paper))',
  };
  const cell = 10;
  const gap = 1;
  const step = cell + gap;
  const size = GRID * step - gap;
  const cells = (['face', 'rim', 'mark'] as const).map((tone) => (
    <path key={tone} d={squaresPath(FACE_SQUARES[tone].map(([r, c]) => [c * step, r * step] as const), cell)} fill={tones[tone]} />
  ));
  return { size, center: size / 2, step, cell, cells };
})();

/**
 * A hand on its own layer, over the face: the browser only moves the layer when the hand turns, and never paints the face
 * again, so a hand can be set on every frame (it used to share the face's drawing and was held to twelve moves a second,
 * which read as stuttering). `ref` is what is turned (`transform: rotate(…)`), about the face's centre.
 */
export const ClockHandLayer = React.forwardRef<HTMLDivElement, { children: React.ReactNode }>(({ children }, ref) => {
  const { size, center } = CLOCK_FACE;
  const at = `${(center / size) * 100}%`;
  return (
    <div ref={ref} aria-hidden className="absolute inset-0 pointer-events-none" style={{ transformOrigin: `${at} ${at}`, willChange: 'transform' }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="block w-full h-full" overflow="visible">{children}</svg>
    </div>
  );
});
ClockHandLayer.displayName = 'ClockHandLayer';
