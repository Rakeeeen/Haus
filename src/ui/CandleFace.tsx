import React from 'react';
import { ICON_STROKE_LINECAP, ICON_STROKE_LINEJOIN } from '@/ui/icons';
import { CANDLE_BOX } from '@/ui/candleBox';

/** The plate the candle stands on, so that its line ends where the digits do; a stub is left when the wax is gone. */
const BASE = 79;
const STUB = 14;
/** What stands over the wax when it is whole: the flame and its wick, or in a break (never lit) the wick alone. */
const CROWN = { flame: 34, wick: 9 };
/** Each starts once that much has burned and runs down at `rate` per whole candle, no longer than `max`. */
const DRIPS = [
  { x: 10, from: 0.05, rate: 60, max: 25 },
  { x: 33, from: 0.2, rate: 50, max: 31 },
  { x: 24, from: 0.5, rate: 38, max: 13 },
];

const percent = (n: number, of: number) => `${(n / of) * 100}%`;
const line = { stroke: 'currentColor', strokeWidth: 4.5, strokeLinecap: ICON_STROKE_LINECAP, strokeLinejoin: ICON_STROKE_LINEJOIN };

/** A box of its own over the drawing, placed in the drawing's units, so what moves in it redraws nothing else. */
const Layer: React.FC<{ className: string; x: number; y: number; width: number; height: number; view: string; children: React.ReactNode }> = ({ className, x, y, width, height, view, children }) => (
  <div className={`${className} absolute`} style={{
    left: percent(x - CANDLE_BOX.x, CANDLE_BOX.width), top: percent(y - CANDLE_BOX.y, CANDLE_BOX.height),
    width: percent(width, CANDLE_BOX.width), height: percent(height, CANDLE_BOX.height),
  }}>
    <svg viewBox={view} className="w-full h-full overflow-visible" fill="none">{children}</svg>
  </div>
);

/**
 * Focus's candle: one ink line. Whole, it is exactly as tall as the numbers, flame and all; shorter, it keeps to their
 * middle. It burns down and runs over the session, its drips going back up as it gathers itself in overtime
 * (domain/focus/candle says how much stands), and a thread of smoke stands over it while paused. It fills the width it is
 * given; `color` is the line's (the timer's accent).
 */
export const CandleFace: React.FC<{ wax: number; lit: boolean; smoking: boolean; inBreak: boolean; color?: string }> = ({ wax, lit, smoking, inBreak, color = 'currentColor' }) => {
  const burned = 1 - wax;
  const crown = inBreak ? CROWN.wick : CROWN.flame;
  const top = BASE - STUB - (BASE - STUB - crown) * wax;
  // Half of what has gone from above it: what is left stands in the middle of the numbers.
  const down = -(top - crown) / 2;
  return (
    <div aria-hidden className="relative w-full" style={{ aspectRatio: `${CANDLE_BOX.width} / ${CANDLE_BOX.height}`, color, transform: `translateY(${percent(down, CANDLE_BOX.height)})` }}>
      <svg viewBox={`${CANDLE_BOX.x} ${CANDLE_BOX.y} ${CANDLE_BOX.width} ${CANDLE_BOX.height}`} className="absolute inset-0 w-full h-full overflow-visible" fill="none">
        <path d={`M 8 ${BASE} V ${top + 2} C 12 ${top - 4} 18 ${top + 2} 23 ${top + 2} C 29 ${top + 2} 32 ${top - 1} 36 ${top + 4} V ${BASE}`} {...line} />
        {/* The pool sunk in the top. */}
        {lit && <ellipse cx="22" cy={top + 5} rx="9" ry="2.2" fill="var(--icon-lit)" />}
        {DRIPS.map(({ x, from, rate, max }) => {
          const length = Math.min(max, BASE - top - 8, (burned - from) * rate);
          if (length < 3) return null;
          const end = top + 3 + length;
          return <path key={x} d={`M ${x - 2} ${top + 2} V ${end - 3} c -3.5 3 -3 8 2 8 s 5.5 -5 2 -8 V ${top + 2}`} {...line} strokeWidth={2.8} fill="var(--paper-dark)" />;
        })}
        <path d={`M -10 ${BASE} H 54`} {...line} />
        <path d={`M 22 ${top + 3} q -1 -7 3 -10`} {...line} strokeWidth={3} />
        {lit && <circle cx="25" cy={top - 7} r="2.2" fill="var(--ember)" />}
      </svg>
      {lit && (
        <Layer className="candle-flame" x={14.5} y={top - 34} width={19} height={28} view="0 0 24 36">
          <path className="candle-tongue" d="M12 0 C14 9 23 16 23 25 C23 32 18 36 12 36 C6 36 1 32 1 25 C1 16 10 9 12 0Z" fill="var(--flame)" />
          <path className="candle-core" d="M12 16 C14 21 18 24 18 28 C18 32 15 34 12 34 C9 34 6 32 6 28 C6 24 10 21 12 16Z" fill="var(--flame-core)" />
        </Layer>
      )}
      {smoking && (
        <Layer className="candle-smoke" x={15} y={top - 44} width={16} height={38} view="0 0 20 48">
          <path d="M 11 46 c -9 -9 9 -13 0 -23 c -8 -8 7 -12 1 -21" {...line} strokeWidth={2.5} />
        </Layer>
      )}
    </div>
  );
};
