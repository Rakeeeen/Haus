import React from 'react';
import { ICON_STROKE_LINECAP } from '@/ui/icons';
import { CLOCK_FACE, ClockHandLayer, GRID } from '@/ui/pixelClockFace';
import { squaresPath } from '@/ui/pixelStyle';
import { useClockHands } from '@/ui/useClockHands';

// One muted dark tone for every emblem — a step above the face, so the hands stay the focus.
const EMBLEM_COLOR = 'color-mix(in srgb, var(--ink) 30%, var(--paper))';

const ClockEmblem = React.memo<{ rows: readonly string[] }>(({ rows }) => {
  const { size, step, cell } = CLOCK_FACE;
  const emblemStep = step / 2;
  const width = Math.max(...rows.map((r) => r.length));
  const x0 = (size - width * emblemStep) / 2;
  // The bottom row ends a few pixels above the 6 o'clock mark (row N - 2 is the last row inside the rim).
  const y0 = (GRID - 2) * step - 4 - rows.length * emblemStep;
  const squares = rows.flatMap((row, r) =>
    [...row].flatMap((ch, c) => (ch === '#' ? [[x0 + c * emblemStep, y0 + r * emblemStep] as const] : [])));
  return <path fill={EMBLEM_COLOR} d={squaresPath(squares, cell / 2)} />;
});
ClockEmblem.displayName = 'ClockEmblem';

/**
 * The same pixel clock as the Focus face, showing the real time in a time
 * zone, with hour, minute and second hands (`useClockHands`): the second hand
 * sweeps at the screen's own frame rate, and the other two creep the way a
 * real clock's do.
 */
export const PixelWallClock = React.memo<{
  timeZone: string;
  width?: string;
  /** A pixel emblem (see CLOCK_EMBLEMS) drawn on the face's lower half, under the hands. */
  emblem?: readonly string[];
}>(({ timeZone, width = '110px', emblem }) => {
  const { size, center, cells } = CLOCK_FACE;
  const hourRef = React.useRef<HTMLDivElement>(null);
  const minuteRef = React.useRef<HTMLDivElement>(null);
  const secondRef = React.useRef<HTMLDivElement>(null);

  useClockHands(timeZone, hourRef, minuteRef, secondRef);

  // The face and its emblem are drawn once; each hand is its own layer over them (ClockHandLayer), the hub on top.
  return (
    <div className="relative" style={{ width }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="block w-full h-auto">
        {cells}
        {emblem && <ClockEmblem rows={emblem} />}
      </svg>
      <ClockHandLayer ref={hourRef}>
        <line x1={center} y1={center + 6} x2={center} y2={center - 34} stroke="var(--ink)" strokeWidth={6} strokeLinecap={ICON_STROKE_LINECAP} />
      </ClockHandLayer>
      <ClockHandLayer ref={minuteRef}>
        <line x1={center} y1={center + 8} x2={center} y2={center - 54} stroke="var(--ink)" strokeWidth={4.5} strokeLinecap={ICON_STROKE_LINECAP} />
      </ClockHandLayer>
      <ClockHandLayer ref={secondRef}>
        <line x1={center} y1={center + 14} x2={center} y2={center - 60} stroke="var(--sepia-mark)" strokeWidth={3.5} strokeLinecap={ICON_STROKE_LINECAP} />
        <circle cx={center} cy={center} r={7.5} fill="var(--sepia-mark)" />
      </ClockHandLayer>
    </div>
  );
});
PixelWallClock.displayName = 'PixelWallClock';
