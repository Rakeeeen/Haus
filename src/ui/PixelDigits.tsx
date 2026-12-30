import React from 'react';
import { DM } from '@/ui/TimerComponents';
import { pixelGap, UNLIT_OPACITY } from '@/ui/pixelStyle';
import { drawsNumerals, numeralWidth, widestNumeral } from '@/ui/arabicNumerals';
import { ArabicNumeral, NumeralStar } from '@/ui/ArabicNumeral';

const CELL = 15;

/** Where each digit of `MM:SS` stands, in the drawing's units. `free`: sized by its width, not pinned by its height. */
function layout(mm: string, ss: string, free: boolean) {
  const cell = CELL;
  const gap = pixelGap(cell);
  const step = cell + gap;
  const digitW = 4 * step - gap;
  const digitH = 5 * step - gap;
  const colGap = step * 1.1;

  const drawn = drawsNumerals();
  // Each digit at its own width, close as the font sets them (Arabic's ١ is under half its ٣); Latin's stand in equal boxes.
  const widthOf = (digit: string) => (drawn ? numeralWidth(digit, digitH) : digitW);
  const between = drawn ? 0 : colGap;
  const mmChars = [...(mm || '0')];
  const ssChars = [ss[0] ?? '0', ss[1] ?? '0'];
  // A face sized by its width (the running timer) would grow and shrink with its digits' widths every second. So it keeps
  // room for the widest digits and is pinned at its stars: the minutes end against them, the seconds start after them, and
  // only the outer edges move. A face sized by its height (a strip's clock) is the same size whatever its width, and stays close.
  const steady = drawn && free;
  const widest = widestNumeral(digitH);
  const mmWidth = mmChars.reduce((sum, ch) => sum + widthOf(ch), 0);
  const mmStart = steady ? mmChars.length * widest - mmWidth : 0;
  const xPositions: number[] = [];
  let curX = mmStart;
  mmChars.forEach((ch) => { xPositions.push(curX); curX += widthOf(ch) + between; });
  const xColon = drawn ? curX + step * 0.8 : curX;
  const xSS = xColon + step * (drawn ? 1.8 : 1.6);
  const ssPositions = [xSS, xSS + widthOf(ssChars[0]) + between];
  const totalW = steady ? xSS + 2 * widest : ssPositions[1] + widthOf(ssChars[1]);
  return { cell, step, digitH, drawn, widthOf, mmChars, ssChars, xPositions, xColon, ssPositions, totalW };
}

/** The whole width of the drawing as it stands, padding and all: what is set beside it takes its share by this. */
export const digitsBoxWidth = (mm: string, ss: string): number => layout(mm, ss, true).totalW + CELL * 2;

/**
 * The timer's `MM:SS` in square pixels: the DM digit bitmaps (TimerComponents). Arabic draws its own digits in the same
 * boxes (`ArabicNumeral`), with stars for the colon.
 */
export const PixelDigits: React.FC<{ mm: string; ss: string; color?: string; maxWidth?: string; height?: string; flush?: boolean }> = ({
  mm, ss, color = 'var(--ink)', maxWidth = 'min(88vw, 480px)', height, flush = false,
}) => {
  const { cell, step, digitH, drawn, widthOf, mmChars, ssChars, xPositions, xColon, ssPositions, totalW } = layout(mm, ss, !height);
  // The padding is breathing room for the big faces; `flush` drops it so the first
  // pixel column sits exactly on the svg's left edge, for aligning against text.
  const pad = flush ? 0 : cell;

  const Dot = drawn ? NumeralStar : DotSquare;
  const renderDigit = (digit: string, tx: number) => drawn
    ? <ArabicNumeral key={tx} digit={digit} x={tx} y={0} width={widthOf(digit)} height={digitH} fill={color} />
    : (DM[digit] ?? DM['0']).flatMap((row, ri) =>
      row.map((val, ci) => (
        <rect
          key={`${tx}-${ri}-${ci}`}
          x={tx + ci * step} y={ri * step} width={cell} height={cell}
          fill={color} opacity={val ? 1 : UNLIT_OPACITY}
        />
      ))
    );

  return (
    <svg
      viewBox={`${-pad} ${-pad} ${totalW + pad * 2} ${digitH + pad * 2}`}
      // `height` pins the digit size regardless of how many digits there are (a 12-hour
      // clock's hour is 1 or 2 digits) — otherwise a fixed width would rescale them.
      style={height ? { height, width: 'auto' } : { width: maxWidth, height: 'auto' }}
      overflow="visible"
    >
      {mmChars.map((ch, i) => renderDigit(ch, xPositions[i]))}
      <Dot x={xColon} y={digitH * 0.22} size={cell} fill={color} opacity={0.5} />
      <Dot x={xColon} y={digitH * 0.62} size={cell} fill={color} opacity={0.5} />
      {renderDigit(ssChars[0], ssPositions[0])}
      {renderDigit(ssChars[1], ssPositions[1])}
    </svg>
  );
};

const DotSquare: React.FC<{ x: number; y: number; size: number; fill: string; opacity: number }> = ({ x, y, size, ...paint }) => (
  <rect x={x} y={y} width={size} height={size} {...paint} />
);
