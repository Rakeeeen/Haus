import React from 'react';
import { DM } from '@/ui/TimerComponents';
import { pixelGap, UNLIT_OPACITY } from '@/ui/pixelStyle';

/** A square and the room to the next, in drawing units; a digit is four squares wide and five tall. */
const CELL = 10;
const GAP = pixelGap(CELL);
const STEP = CELL + GAP;
const DIGIT_W = 4 * STEP - GAP;
const SPACE = STEP;
/** The goal is drawn at this share of the count's size, standing on the same line. */
const GOAL_SCALE = 0.62;
const HEIGHT = 5 * STEP - GAP;
/** A new number lights row by row, from the top. */
const ROW_DELAY_MS = 25;

const digits = (text: string, ink: number) => [...text].map((digit, i) => (
  <g key={i} className="pixel-digit" transform={`translate(${i * (DIGIT_W + SPACE)} 0)`}>
    {(DM[digit] ?? DM['0']).flatMap((row, y) => row.map((on, x) => (
      <rect
        key={`${x},${y}`} x={x * STEP} y={y * STEP} width={CELL} height={CELL} fill="var(--ink)"
        className="motion-reduce:!transition-none"
        style={{ opacity: on ? ink : UNLIT_OPACITY * ink * ink, transition: 'opacity 0.18s ease', transitionDelay: `${y * ROW_DELAY_MS}ms` }}
      />
    )))}
  </g>
));
const widthOf = (text: string) => text.length * (DIGIT_W + SPACE) - SPACE;

/**
 * "So many of so many" in squares: the count large, then its goal small and faint beside it, with a little rising row of
 * squares between them where a slash would be. When the count changes, its squares turn over row by row. `height` is the
 * count's height on screen.
 */
export const PixelCount: React.FC<{ value: number; of: number; height: number | string; className?: string }> = ({ value, of, height, className = '' }) => {
  const count = String(value);
  const goal = String(of);
  const dotsAt = widthOf(count) + 14;
  const goalAt = dotsAt + 3 * STEP + 10;
  const width = goalAt + widthOf(goal) * GOAL_SCALE;
  return (
    <svg role="img" aria-label={`${value} of ${of}`} viewBox={`0 0 ${width} ${HEIGHT}`} style={{ height, width: 'auto', maxWidth: '100%' }} className={className}>
      {digits(count, 1)}
      {/* Three small squares climbing from the line toward the goal, the last one in purple; they move over as the count widens. */}
      <g className="pixel-slide" style={{ transform: `translateX(${dotsAt}px)` }}>
        {[0, 1, 2].map((i) => (
          <rect key={i} x={i * STEP} y={HEIGHT - 7 - i * 9} width={7} height={7} fill={i === 2 ? 'var(--sepia-mark)' : 'var(--ink)'} opacity={i === 2 ? 1 : 0.18 + i * 0.14} />
        ))}
      </g>
      <g className="pixel-slide" style={{ transform: `translate(${goalAt}px, ${HEIGHT * (1 - GOAL_SCALE)}px) scale(${GOAL_SCALE})` }}>{digits(goal, 0.62)}</g>
    </svg>
  );
};
