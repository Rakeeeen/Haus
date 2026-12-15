import React, { useEffect, useState } from 'react';
import { NUMERAL_FONT, NUMERAL_RISE, starPoints } from '@/ui/arabicNumerals';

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

/** How long a turn takes (global.css `.numeral-in` / `.numeral-out`); the old digit is dropped a little after. */
const TURN_MS = 350;

/**
 * An Arabic digit that turns over the way the squared digits do: when it changes, the new one is drawn in from the top, row by
 * row, as the old one is wiped away from the top, so the two meet in the middle for a moment. A first drawing doesn't turn.
 */
export const TurningNumeral: React.FC<React.ComponentProps<typeof ArabicNumeral>> = ({ digit, ...rest }) => {
  const [seen, setSeen] = useState(digit);
  const [leaving, setLeaving] = useState<string | null>(null);
  if (seen !== digit) { setSeen(digit); setLeaving(seen); }
  useEffect(() => {
    if (leaving === null) return;
    const gone = window.setTimeout(() => setLeaving(null), TURN_MS);
    return () => window.clearTimeout(gone);
  }, [leaving]);
  return (
    <>
      {leaving !== null && <g className="numeral-out"><ArabicNumeral digit={leaving} {...rest} /></g>}
      <g key={digit} className={leaving !== null ? 'numeral-in' : undefined}><ArabicNumeral digit={digit} {...rest} /></g>
    </>
  );
};
