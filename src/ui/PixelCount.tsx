import { tr } from '@/lib/i18n';
import React from 'react';
import { isRtl } from '@/lib/lang';
import { DM } from '@/ui/TimerComponents';
import { pixelGap, UNLIT_OPACITY } from '@/ui/pixelStyle';
import { drawsNumerals, NUMERAL_ZERO_MIDDLE, numeralInk, numeralStarts, numeralWidth } from '@/ui/arabicNumerals';
import { NumeralStar, TurningNumeral } from '@/ui/ArabicNumeral';

const CELL = 10;
const GAP = pixelGap(CELL);
const STEP = CELL + GAP;
const DIGIT_W = 4 * STEP - GAP;
const SPACE = STEP;
/** The goal is drawn at this share of the count's size, standing on the same line. */
const GOAL_SCALE = 0.62;
const HEIGHT = 5 * STEP - GAP;
/** The three marks between count and goal: their size and how far each climbs past the last. */
const MARK = 7, MARK_RISE = 9;
const MARKS_WIDE = 2 * STEP + MARK;
/** Latin's squares climb from the line; Arabic's stars climb about the middle of ٠, so a zero sits in them rather than above. */
const markTop = (i: number, drawn: boolean) => (drawn ? HEIGHT * (1 - NUMERAL_ZERO_MIDDLE) - MARK / 2 + (1 - i) * MARK_RISE : HEIGHT - MARK - i * MARK_RISE);
/** The room between the count's ink and the marks, and between the marks and the goal's ink: the same on both sides. */
const ROOM = 14;
/** One of Latin's climbing marks: a square, as the digits are drawn. */
const PixelMark: React.FC<{ x: number; y: number; size: number; fill: string; opacity: number }> = ({ x, y, size, ...paint }) => (
  <rect x={x} y={y} width={size} height={size} {...paint} />
);
/** A new number lights row by row, from the top. */
const ROW_DELAY_MS = 25;

/** Where a number's ink starts and ends: Latin's digits fill equal boxes; Arabic's are set at their own widths, with room of their own. */
const inkOf = (text: string, drawn: boolean): [number, number] => (drawn ? numeralInk(text, HEIGHT) : [0, text.length * (DIGIT_W + SPACE) - SPACE]);
const startsOf = (text: string, drawn: boolean) => (drawn ? numeralStarts(text, HEIGHT) : [...text].map((_, i) => i * (DIGIT_W + SPACE)));

const digits = (text: string, ink: number, drawn: boolean) => [...text].map((digit, i) => (
  <g key={i} className="pixel-digit" transform={`translate(${startsOf(text, drawn)[i]} 0)`}>
    {drawn
      ? <TurningNumeral digit={digit} x={0} y={0} width={numeralWidth(digit, HEIGHT)} height={HEIGHT} fill="var(--ink)" opacity={ink} />
      : (DM[digit] ?? DM['0']).flatMap((row, y) => row.map((on, x) => (
        <rect
          key={`${x},${y}`} x={x * STEP} y={y * STEP} width={CELL} height={CELL} fill="var(--ink)" className="motion-reduce:!transition-none"
          style={{ opacity: on ? ink : UNLIT_OPACITY * ink * ink, transition: 'opacity 0.18s ease', transitionDelay: `${y * ROW_DELAY_MS}ms` }}
        />
      )))}
  </g>
));

/**
 * Where the count, the marks and the goal start, left to right as they stand: each set so its ink is `ROOM` from the next one's. In
 * Arabic the row reads from the right, so the count stands there and climbs leftwards to its goal (the digits themselves don't turn).
 */
function layout(count: string, goal: string, drawn: boolean, rtl: boolean) {
  const countInk = inkOf(count, drawn);
  const goalInk = inkOf(goal, drawn).map((x) => x * GOAL_SCALE) as [number, number];
  const order: [number, number][] = rtl ? [goalInk, [0, MARKS_WIDE], countInk] : [countInk, [0, MARKS_WIDE], goalInk];
  let x = 0;
  const starts = order.map(([from, to]) => { const start = x - from; x += to - from + ROOM; return start; });
  const [countAt, marksAt, goalAt] = rtl ? [starts[2], starts[1], starts[0]] : starts;
  return { countAt, marksAt, goalAt, width: x - ROOM };
}

/**
 * "So many of so many" in squares: the count large, then its goal small and faint beside it, with a little rising row of
 * squares (stars in Arabic) between them where a slash would be, the last one in purple. When the count changes, its squares
 * turn over row by row and the marks and goal move over. `height` is the count's height on screen.
 */
export const PixelCount: React.FC<{ value: number; of: number; height: number | string; className?: string }> = ({ value, of, height, className = '' }) => {
  const drawn = drawsNumerals();
  const rtl = isRtl();
  const count = String(value);
  const goal = String(of);
  const { countAt, marksAt, goalAt, width } = layout(count, goal, drawn, rtl);
  const Mark = drawn ? NumeralStar : PixelMark;
  return (
    <svg role="img" aria-label={tr('{value} of {of}', { value, of })} viewBox={`0 0 ${width} ${HEIGHT}`} style={{ height, width: 'auto', maxWidth: '100%' }} className={className}>
      <g transform={`translate(${countAt} 0)`}>{digits(count, 1, drawn)}</g>
      <g className="pixel-slide" style={{ transform: `translateX(${marksAt}px)` }}>
        {[0, 1, 2].map((i) => (
          <Mark key={i} x={(rtl ? 2 - i : i) * STEP} y={markTop(i, drawn)} size={MARK} fill={i === 2 ? 'var(--sepia-mark)' : 'var(--ink)'} opacity={i === 2 ? 1 : 0.18 + i * 0.14} />
        ))}
      </g>
      <g className="pixel-slide" style={{ transform: `translate(${goalAt}px, ${HEIGHT * (1 - GOAL_SCALE)}px) scale(${GOAL_SCALE})` }}>{digits(goal, 0.62, drawn)}</g>
    </svg>
  );
};
