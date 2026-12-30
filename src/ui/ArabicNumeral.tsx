// audit-disable-file index-key — a digit's place is what it is
import React, { useEffect, useId, useState } from 'react';
import { NUMERAL_FONT, NUMERAL_RISE, numeralStarts, numeralWidth, starPoints } from '@/ui/arabicNumerals';

type Paint = { fill?: string; opacity?: number; className?: string; style?: React.CSSProperties };

/**
 * One Arabic digit in Thmanyah, standing `height` tall, centred in `width` (its own, `numeralWidth`) from `x`; `y` is the top.
 */
export const ArabicNumeral: React.FC<{ digit: string; x: number; y: number; width: number; height: number } & Paint> = ({
  digit, x, y, width, height, fill = 'currentColor', ...paint
}) => (
  <text
    x={x + width / 2} y={y + height} textAnchor="middle" fill={fill}
    fontFamily={NUMERAL_FONT} fontWeight={700} fontSize={height / NUMERAL_RISE} {...paint}
  >
    {digit}
  </text>
);

/** A small eight-pointed star, in place of a square (the clock's colon, the count's climbing marks), `size` across. */
export const NumeralStar: React.FC<{ x: number; y: number; size: number } & Paint> = ({ x, y, size, fill = 'currentColor', ...paint }) => (
  <polygon points={starPoints(x + size / 2, y + size / 2, size * 0.62)} fill={fill} {...paint} />
);

/** A number in Arabic digits, each set at its own width from `x` 0 (`numeralStarts`), `height` tall. */
const NumeralText: React.FC<{ text: string; height: number } & Paint> = ({ text, height, ...paint }) => {
  const starts = numeralStarts(text, height);
  return <>{[...text].map((digit, i) => <ArabicNumeral key={i} digit={digit} x={starts[i]} y={0} width={numeralWidth(digit, height)} height={height} {...paint} />)}</>;
};

/** How long the wipe takes (global.css `.numeral-wipe`), and how soft its edge is, as a share of the number's height. */
const WIPE_MS = 460;
const EDGE = 0.5;
/** How far a glyph may draw beyond its box, above or below, that the wipe must still cover. */
const SPILL = 0.3;

/**
 * A number that turns over the way the squared digits do, from the top down, but as one soft wipe rather than in steps: a
 * feathered edge runs down the number, the new one above it and the old one below, so the change reads as a single smooth
 * movement whatever the screen's frame rate. The old number keeps its own digits and widths while it goes, so nothing jumps
 * sideways. A first drawing doesn't turn; with reduced motion the new number is simply there (global.css).
 */
export const TurningNumber: React.FC<{ text: string; height: number } & Paint> = ({ text, height, ...paint }) => {
  const [seen, setSeen] = useState(text);
  const [leaving, setLeaving] = useState<string | null>(null);
  const [turn, setTurn] = useState(0);
  const id = useId().replace(/:/g, '');
  if (seen !== text) { setSeen(text); setLeaving(seen); setTurn((n) => n + 1); }
  useEffect(() => {
    if (leaving === null) return;
    const gone = window.setTimeout(() => setLeaving(null), WIPE_MS + 60);
    return () => window.clearTimeout(gone);
  }, [leaving, turn]);
  if (leaving === null) return <NumeralText text={text} height={height} {...paint} />;

  const edge = height * EDGE;
  const spill = height * SPILL;
  // The edge starts wholly above the number (and what it spills) and ends wholly below it.
  const wipe = { '--wipe-from': `${-(height + edge + spill)}px`, '--wipe-to': `${spill}px` } as React.CSSProperties;
  const area = { x: -height * 8, y: -height * 4, width: height * 24, height: height * 9 };
  const sheet = (fill: string) => <rect key={turn} className="numeral-wipe" {...area} fill={fill} style={wipe} />;
  const ramp = (from: string, to: string, name: string) => (
    <linearGradient id={`${id}-${name}`} gradientUnits="userSpaceOnUse" x1={0} y1={height} x2={0} y2={height + edge}>
      <stop offset={0} stopColor={from} />
      <stop offset={1} stopColor={to} />
    </linearGradient>
  );
  return (
    <>
      <defs>
        {ramp('#fff', '#000', 'in')}
        {ramp('#000', '#fff', 'out')}
        <mask id={`${id}-new`} maskUnits="userSpaceOnUse" {...area}>{sheet(`url(#${id}-in)`)}</mask>
        <mask id={`${id}-old`} maskUnits="userSpaceOnUse" {...area}>{sheet(`url(#${id}-out)`)}</mask>
      </defs>
      <g mask={`url(#${id}-old)`}><NumeralText text={leaving} height={height} {...paint} /></g>
      <g mask={`url(#${id}-new)`}><NumeralText text={text} height={height} {...paint} /></g>
    </>
  );
};
