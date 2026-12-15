import React from 'react';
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
