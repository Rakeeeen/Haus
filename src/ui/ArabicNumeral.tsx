import React, { useEffect, useId, useState } from 'react';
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

/** The rows a digit turns over in, as the squared digits' five; each fades over `FADE_MS` a little after the one above it (global.css `.numeral-in` / `.numeral-out`). */
const BANDS = 5;
const STAGGER_MS = 25;
const FADE_MS = 180;
/** The turn's whole length, and a little over, before the old digit is dropped. */
const TURN_MS = (BANDS - 1) * STAGGER_MS + FADE_MS + 70;

/**
 * An Arabic digit that turns over the way the squared digits do: when it changes, it is cut into five rows and each row fades from the
 * old digit to the new one, a little after the row above it, so the change runs down the number as a wave. A first drawing doesn't turn.
 */
export const TurningNumeral: React.FC<React.ComponentProps<typeof ArabicNumeral>> = ({ digit, ...rest }) => {
  const [seen, setSeen] = useState(digit);
  const [leaving, setLeaving] = useState<string | null>(null);
  const clips = useId().replace(/:/g, '');
  if (seen !== digit) { setSeen(digit); setLeaving(seen); }
  useEffect(() => {
    if (leaving === null) return;
    const gone = window.setTimeout(() => setLeaving(null), TURN_MS);
    return () => window.clearTimeout(gone);
  }, [leaving]);
  if (leaving === null) return <ArabicNumeral digit={digit} {...rest} />;

  const { x, y, width, height } = rest;
  const row = height / BANDS;
  const rows = Array.from({ length: BANDS }, (_, k) => k);
  return (
    <>
      <defs>
        {rows.map((k) => (
          // The first row reaches up and the last reaches down, so nothing the glyph draws beyond its box is cut.
          <clipPath key={k} id={`${clips}-${k}`} clipPathUnits="userSpaceOnUse">
            <rect x={x - width} width={width * 3} y={k === 0 ? y - height : y + k * row} height={row + (k === 0 || k === BANDS - 1 ? height : 0)} />
          </clipPath>
        ))}
      </defs>
      {rows.map((k) => (
        <g key={k} clipPath={`url(#${clips}-${k})`}>
          <g className="numeral-out" style={{ animationDelay: `${k * STAGGER_MS}ms` }}><ArabicNumeral digit={leaving} {...rest} /></g>
          <g className="numeral-in" style={{ animationDelay: `${k * STAGGER_MS}ms` }}><ArabicNumeral digit={digit} {...rest} /></g>
        </g>
      ))}
    </>
  );
};
