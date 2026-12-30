import React from 'react';
import { ICON_STROKE_LINECAP, ICON_STROKE_LINEJOIN } from '@/ui/icons';
import { CANDLE_BOX } from '@/ui/candleBox';

/** The digits' glyph height, where the candle stands; a stub is left when the wax is gone. */
const BASE = 81;
const STUB = 24;
/** Each starts once that much has burned and runs down at `rate` per whole candle, no longer than `max`. */
const DRIPS = [
  { x: 10, from: 0.05, rate: 110, max: 46 },
  { x: 33, from: 0.2, rate: 90, max: 58 },
  { x: 24, from: 0.5, rate: 70, max: 24 },
];

const percent = (n: number, of: number) => `${(n / of) * 100}%`;
const line = { stroke: 'currentColor', strokeWidth: 4.5, strokeLinecap: ICON_STROKE_LINECAP, strokeLinejoin: ICON_STROKE_LINEJOIN };

/** A box of its own over the drawing, placed in the drawing's units, so what moves in it redraws nothing else. */
const Layer: React.FC<{ className: string; x: number; y: number; width: number; height: number; children: React.ReactNode }> = ({ className, x, y, width, height, children }) => (
  <div className={`${className} absolute`} style={{
    left: percent(x - CANDLE_BOX.x, CANDLE_BOX.width), top: percent(y - CANDLE_BOX.y, CANDLE_BOX.height),
    width: percent(width, CANDLE_BOX.width), height: percent(height, CANDLE_BOX.height),
  }}>
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible" fill="none">{children}</svg>
  </div>
);

/**
 * Focus's candle: one ink line, as tall as the numbers beside it. It burns down and runs over the session, its drips going
 * back up as it gathers itself in overtime (domain/focus/candle says how much stands), and a thread of smoke stands over it
 * while paused. It fills the width it is given; `color` is the line's (the timer's accent).
 */
export const CandleFace: React.FC<{ wax: number; lit: boolean; smoking: boolean; color?: string }> = ({ wax, lit, smoking, color = 'currentColor' }) => {
  const burned = 1 - wax;
  const top = BASE - STUB - (BASE - STUB) * wax;
  return (
    <div aria-hidden className="relative w-full" style={{ aspectRatio: `${CANDLE_BOX.width} / ${CANDLE_BOX.height}`, color }}>
      <svg viewBox={`${CANDLE_BOX.x} ${CANDLE_BOX.y} ${CANDLE_BOX.width} ${CANDLE_BOX.height}`} className="absolute inset-0 w-full h-full overflow-visible" fill="none">
        <path d={`M 8 ${BASE} V ${top + 2} C 12 ${top - 4} 18 ${top + 2} 23 ${top + 2} C 29 ${top + 2} 32 ${top - 1} 36 ${top + 4} V ${BASE}`} {...line} />
        {/* The pool sunk in the top. */}
        {lit && <ellipse cx="22" cy={top + 5} rx="9" ry="2.2" fill="var(--icon-lit)" />}
        {DRIPS.map(({ x, from, rate, max }) => {
          const length = Math.min(max, BASE - top - 12, (burned - from) * rate);
          if (length < 3) return null;
          const end = top + 3 + length;
          return <path key={x} d={`M ${x - 2} ${top + 2} V ${end - 3} c -3.5 3 -3 8 2 8 s 5.5 -5 2 -8 V ${top + 2}`} {...line} strokeWidth={2.8} fill="var(--paper-dark)" />;
        })}
        <path d={`M -10 ${BASE + 2} H 54`} {...line} />
        <path d={`M 22 ${top + 3} q -1 -7 3 -10`} {...line} strokeWidth={3} />
        {lit && <circle cx="25" cy={top - 7} r="2.2" fill="var(--ember)" />}
      </svg>
      {lit && (
        <Layer className="candle-flame" x={12} y={top - 43} width={24} height={36}>
          <path className="candle-tongue" d="M12 0 C14 9 23 16 23 25 C23 32 18 36 12 36 C6 36 1 32 1 25 C1 16 10 9 12 0Z" fill="var(--flame)" />
          <path className="candle-core" d="M12 16 C14 21 18 24 18 28 C18 32 15 34 12 34 C9 34 6 32 6 28 C6 24 10 21 12 16Z" fill="var(--flame-core)" />
        </Layer>
      )}
      {smoking && (
        <Layer className="candle-smoke" x={14} y={top - 58} width={20} height={48}>
          <path d="M 11 46 c -9 -9 9 -13 0 -23 c -8 -8 7 -12 1 -21" {...line} strokeWidth={2.5} />
        </Layer>
      )}
    </div>
  );
};
