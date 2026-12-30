// audit-disable-file index-key — a digit's place is what it is
import React from 'react';
import { DM } from '@/ui/TimerComponents';
import { squaresPath } from '@/ui/pixelStyle';
import { BASE_TILE_COLUMNS, layoutDayTile } from '@/ui/dayTileLayout';
import { drawsNumerals, numeralStarts, numeralsWidth, numeralWidth } from '@/ui/arabicNumerals';
import { ArabicNumeral } from '@/ui/ArabicNumeral';

// Same cells and tones as the pixel clocks' face: a rim ring around an inside, with the
// 5-row day number in the exact middle. The tile is 13 rows tall; its width adapts to the
// number (see layoutDayTile) so the lit digits are always centred on whole columns.
const ROWS = 13;
const FACE = 'color-mix(in srgb, var(--ink) 16%, var(--paper))';
const RIM = 'color-mix(in srgb, var(--ink) 38%, var(--paper))';
const CELL = 10;
const GAP = 1;
const STEP = CELL + GAP;
const DAY_ROW = Math.floor((ROWS - 5) / 2);

/**
 * Today's date: a pixel tile with the day number in the middle, in the Focus
 * dot-matrix font and green on the same face as the clocks, and the month's
 * name beneath it, outside the square, in small plain type.
 */
export const PixelDateTile: React.FC<{ date: { day: number; monthName: string }; width?: string }> = ({ date, width = '84px' }) => {
  const digits = [...String(date.day)];
  // Centre what's actually lit, not the 4-column glyph boxes: "1" only lights three columns,
  // so boxes would leave "10" visibly off-centre.
  const glyphs = digits.map((d) => {
    const rows = DM[d] ?? DM['0'];
    const lit = rows.flatMap((row) => row.flatMap((on, c) => (on ? [c] : [])));
    const first = Math.min(...lit);
    return { rows, first, width: Math.max(...lit) - first + 1 };
  });
  const drawn = drawsNumerals();
  const { columns, starts } = drawn ? { columns: BASE_TILE_COLUMNS, starts: [] } : layoutDayTile(glyphs.map((g) => g.width));

  const inside: [number, number][] = [];
  const rim: [number, number][] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < columns; c++) {
      const isRim = r === 0 || c === 0 || r === ROWS - 1 || c === columns - 1;
      (isRim ? rim : inside).push([c * STEP, r * STEP]);
    }
  }
  const cells: React.ReactNode[] = [
    <path key="face" d={squaresPath(inside, CELL)} fill={FACE} />,
    <path key="rim" d={squaresPath(rim, CELL)} fill={RIM} />,
  ];
  if (drawn) {
    // Arabic sets its number in Thmanyah, a little taller than Latin's five rows (its strokes are finer), centred on the tile.
    const height = 6.5 * STEP;
    const day = digits.join('');
    const starts = numeralStarts(day, height, (columns * STEP - GAP - numeralsWidth(day, height)) / 2);
    digits.forEach((digit, i) => cells.push(
      <ArabicNumeral key={`d${i}`} digit={digit} x={starts[i]} y={(ROWS * STEP - GAP - height) / 2} width={numeralWidth(digit, height)} height={height} fill="var(--sepia-mark)" />,
    ));
  } else {
    const lit = glyphs.flatMap(({ rows, first }, i) => rows.flatMap((row, r) =>
      row.flatMap((on, c) => (on ? [[(starts[i] + c - first) * STEP, (DAY_ROW + r) * STEP] as const] : []))));
    cells.push(<path key="day" d={squaresPath(lit, CELL)} fill="var(--sepia-mark)" />);
  }

  // The tile keeps the same pixel size whatever its width: a wider tile just grows past
  // `width` (centred), and the month name stays centred under it.
  return (
    <div className="flex flex-col items-center gap-1.5" style={{ width }}>
      <svg
        viewBox={`0 0 ${columns * STEP - GAP} ${ROWS * STEP - GAP}`}
        style={{ width: `${(columns / BASE_TILE_COLUMNS) * 100}%`, height: 'auto', flexShrink: 0 }}
      >
        {cells}
      </svg>
      <span className="font-mono-main text-[10px] font-normal leading-none">{date.monthName}</span>
    </div>
  );
};
