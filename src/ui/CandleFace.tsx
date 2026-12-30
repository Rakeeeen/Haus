import React from 'react';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { CANDLE_ICON } from '@/ui/candleIcon.data';

/** Units of the 1000-unit canvas (scripts/illustrations/sections.py): where the drawn rim is, and where the wax goes. */
const DRAWN_RIM = 400;
/** The rim of a whole candle, and how far down it comes: a stub is left, so there is still a candle to gather back. */
const WHOLE_RIM = 330;
const BURNS = 320;
/** The socket's lip: nothing of the wax is seen below it. */
const SOCKET = 722;
/** Cropped to what is drawn, with the flame's headroom. */
const CROP = { x: 170, y: 60, width: 780, height: 840 };
const VIEW_BOX = `${CROP.x} ${CROP.y} ${CROP.width} ${CROP.height}`;

/** Each runs over the rim once that much has burned, and only while there is wax enough under it to run down. */
const DRIPS = [
  { part: 'drip_a', from: 0.08, length: 90 },
  { part: 'drip_b', from: 0.26, length: 150 },
] as const;

/** Wax on its way back up both sides, in canvas units across. */
const RISING = [378, 622, 394];
const BEAD = { x: 452, y: 432, width: 96, height: 134 };

const percent = (n: number, of: number) => `${(n / of) * 100}%`;

/**
 * Focus's candle, drawn like the rest of Haus. It burns down and runs over the session, a thread of smoke stands over it
 * while paused, and in overtime the wax climbs back until it is whole and lights again (domain/focus/candle). The flame
 * flickers by the drawings' own line boil; `color` is the line's (the timer's accent).
 */
export const CandleFace: React.FC<{
  wax: number;
  lit: boolean;
  gathering: boolean;
  /** Lit once and put out. */
  smoking: boolean;
  color?: string;
  /** px, or any CSS length. */
  size?: number | string;
}> = ({ wax, lit, gathering, smoking, color = 'currentColor', size = 140 }) => {
  const id = `candle-${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const top = WHOLE_RIM + BURNS * (1 - wax);
  const onRim = `translate(0 ${top - DRAWN_RIM})`;
  const drips = DRIPS.filter(({ from, length }) => 1 - wax >= from && top + 24 + length < SOCKET);
  const { parts } = CANDLE_ICON;

  return (
    // The width is spelled out, as the hourglass's is: WebKit doesn't take it from the height in a centred column.
    <div aria-hidden className="relative" style={{ height: size, width: `calc(${typeof size === 'number' ? `${size}px` : size} * ${CROP.width / CROP.height})`, color }}>
      <SketchSvg size="100%" viewBox={VIEW_BOX}>
        <defs>
          <clipPath id={`${id}-w`}><rect x={0} y={top} width={1000} height={1000} /></clipPath>
        </defs>
        <g clipPath={`url(#${id}-w)`}><Boil frames={parts.wax} paused={!lit} /></g>
        <Boil frames={CANDLE_ICON.frames} paused={!lit} />
        <g transform={onRim}>
          <Boil frames={parts.top} paused={!lit} />
          {drips.map(({ part }) => <Boil key={part} frames={parts[part]} paused={!lit} />)}
          {lit && (
            <g style={{ '--icon-lit': 'var(--flame)' } as React.CSSProperties}>
              <Boil frames={parts.flame} cycle={0.45} />
              <Boil frames={parts.rays} />
            </g>
          )}
          {smoking && <Boil frames={parts.smoke} />}
        </g>
      </SketchSvg>
      {/* Each bead rides a box of its own, as tall as its climb, so its way up redraws nothing. */}
      {gathering && RISING.map((x, i) => (
        <div key={x} className="candle-rise absolute pointer-events-none" style={{
          left: percent(x - BEAD.width / 4 - CROP.x, CROP.width), width: percent(BEAD.width / 2, CROP.width),
          top: percent(top - CROP.y, CROP.height), height: percent(SOCKET - top, CROP.height), animationDelay: `${i * 0.8}s`,
        }}>
          <svg viewBox={`${BEAD.x} ${BEAD.y} ${BEAD.width} ${BEAD.height}`} className="absolute bottom-0 w-full" overflow="visible">
            <Boil frames={parts.drop} />
          </svg>
        </div>
      ))}
    </div>
  );
};
