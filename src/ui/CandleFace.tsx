import React from 'react';
import { ICON_STROKE_LINECAP } from '@/ui/icons';
import { BASE, bodyPath, drips, puddle, topOf, VIEW } from '@/ui/candleShape';

const percent = (n: number, of: number) => `${(n / of) * 100}%`;
/** The flame's box and its glow, in the canvas's units, standing on the wick. */
const FLAME = { width: 30, height: 56, below: 10 };
const GLOW = 122;
const RISING = [{ x: 58, size: 8 }, { x: 143, size: 8 }, { x: 66, size: 6 }];

const Flame: React.FC<{ id: string }> = ({ id }) => (
  <svg viewBox="0 0 30 56" className="w-full h-full overflow-visible">
    <defs>
      <radialGradient id={`${id}-f`} cx="0.5" cy="0.72" r="0.62">
        <stop offset="0" stopColor="#FFF8D6" />
        <stop offset="0.38" stopColor="#FFD45C" />
        <stop offset="0.72" stopColor="#FF9522" />
        <stop offset="1" stopColor="#E8590C" stopOpacity="0.55" />
      </radialGradient>
      <radialGradient id={`${id}-blue`}>
        <stop offset="0" stopColor="#3D6BE8" stopOpacity="0.75" />
        <stop offset="1" stopColor="#3D6BE8" stopOpacity="0" />
      </radialGradient>
    </defs>
    <path d="M15 0 C 19 12 29 24 29 38 C 29 49 22 56 15 56 C 8 56 1 49 1 38 C 1 24 11 12 15 0 Z" fill={`url(#${id}-f)`} />
    <path className="candle-core" d="M15 22 C 17 29 21 35 21 42 C 21 48 18 51 15 51 C 12 51 9 48 9 42 C 9 35 13 29 15 22 Z" fill="#FFFDF0" />
    <ellipse cx="15" cy="51" rx="10" ry="6" fill={`url(#${id}-blue)`} />
  </svg>
);

/**
 * Focus's candle: it burns and drips over the session, its flame out while paused, and in overtime the wax climbs back
 * until it is whole and lights again (domain/focus/candle). Only the flame moves by itself, as a box of its own, so the
 * wax is drawn again just when the clock moves.
 */
export const CandleFace: React.FC<{
  wax: number;
  lit: boolean;
  gathering: boolean;
  /** Lit once and put out: a thread of smoke. */
  smoking: boolean;
  /** px, or any CSS length. */
  size?: number | string;
}> = ({ wax, lit, gathering, smoking, size = 140 }) => {
  const id = `candle-${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const top = topOf(wax);
  const { rx, ry } = puddle(wax);
  const tip = top - 11;
  const flameTop = tip + FLAME.below - FLAME.height;

  return (
    <div aria-hidden className="relative" style={{ height: size, width: `calc(${typeof size === 'number' ? `${size}px` : size} * ${VIEW.width / VIEW.height})` }}>
      {lit && (
        <div className="candle-glow absolute rounded-full" style={{
          left: percent(VIEW.width / 2 - GLOW / 2, VIEW.width), width: percent(GLOW, VIEW.width), aspectRatio: '1',
          top: percent(flameTop + FLAME.height / 2 - GLOW / 2, VIEW.height),
        }} />
      )}
      <svg viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} className="relative w-full h-full overflow-visible">
        <defs>
          <linearGradient id={`${id}-w`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="var(--wax-shade)" />
            <stop offset="0.34" stopColor="var(--wax-light)" />
            <stop offset="0.68" stopColor="var(--wax)" />
            <stop offset="1" stopColor="var(--wax-shade)" />
          </linearGradient>
          <linearGradient id={`${id}-d`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="var(--wax-shade)" />
            <stop offset="0.4" stopColor="var(--wax-light)" />
            <stop offset="1" stopColor="var(--wax-pool)" />
          </linearGradient>
          <clipPath id={`${id}-body`}><path d={bodyPath(top)} /></clipPath>
          <linearGradient id={`${id}-warm`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#FF9D2E" stopOpacity="0.5" />
            <stop offset="1" stopColor="#FF9D2E" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* The dish it stands in, its lip catching the light. */}
        <ellipse cx="100" cy={BASE + 9} rx="88" ry="15" fill="var(--candle-dish-deep)" />
        <ellipse cx="100" cy={BASE + 5} rx="82" ry="11.5" fill="var(--candle-dish)" />
        <path d={`M 14 ${BASE + 8} C 30 ${BASE + 24} 170 ${BASE + 24} 186 ${BASE + 8}`} fill="none" stroke="var(--candle-dish-lip)" strokeWidth="1.5" strokeLinecap={ICON_STROKE_LINECAP} />
        <ellipse cx="100" cy={BASE + 4} rx={rx + 8} ry={ry + 2} fill="#000" opacity="0.18" />

        <ellipse cx="100" cy={BASE + 2} rx={rx} ry={ry} fill="var(--wax)" />
        <ellipse cx="96" cy={BASE} rx={rx * 0.8} ry={ry * 0.55} fill="var(--wax-light)" opacity="0.7" />

        <path d={bodyPath(top)} fill={`url(#${id}-w)`} />
        {/* Light through the wax under the flame. */}
        {lit && <rect x="62" y={top - 8} width="76" height={62} fill={`url(#${id}-warm)`} clipPath={`url(#${id}-body)`} />}

        {/* The melted top: a soft lip, the pool sunk inside it, and the flame's shine on the pool. */}
        <ellipse cx="100" cy={top + 3} rx="34" ry="6.5" fill="var(--wax-light)" opacity="0.75" />
        <ellipse cx="100" cy={top + 3.5} rx="28" ry="5" fill="var(--wax-pool)" />
        <path d={`M 72 ${top + 3.5} C 76 ${top - 3} 124 ${top - 3} 128 ${top + 3.5}`} fill="none" stroke="var(--wax-shade)" strokeWidth="1" opacity="0.7" />
        <ellipse cx="96" cy={top + 4} rx="11" ry="1.8" fill="#FFFBEF" opacity={lit ? 0.9 : 0.4} />

        {drips(wax).map(({ d, x, end, half }) => (
          <g key={x}>
            <path d={d} fill={`url(#${id}-d)`} />
            <ellipse cx={x - half * 0.3} cy={end - half * 0.4} rx={half * 0.28} ry={half * 0.55} fill="#FFFBEF" opacity="0.8" />
          </g>
        ))}

        <path d={`M 100 ${top + 3} C 99 ${top - 4} 100 ${top - 8} 104 ${tip}`} fill="none" stroke="#2A2118" strokeWidth="2.6" strokeLinecap={ICON_STROKE_LINECAP} />
        {lit && <circle cx="104" cy={tip} r="1.8" fill="#FF7A1A" />}

      </svg>
      {smoking && (
        <div className="candle-smoke absolute" style={{ left: percent(90, VIEW.width), width: percent(24, VIEW.width), top: percent(tip - 62, VIEW.height), height: percent(60, VIEW.height) }}>
          <svg viewBox="0 0 24 60" className="w-full h-full overflow-visible">
            <path d="M 14 58 c -8 -12 9 -16 1 -28 c -7 -11 6 -16 2 -28" fill="none" stroke="var(--ink-mute)" strokeWidth="2" strokeLinecap={ICON_STROKE_LINECAP} />
          </svg>
        </div>
      )}
      {/* Wax on its way back up both sides: each drop rides a box as tall as its climb. */}
      {gathering && RISING.map(({ x, size: width }, i) => (
        <div key={x} className="candle-rise absolute pointer-events-none" style={{ left: percent(x - width / 2, VIEW.width), width: percent(width, VIEW.width), top: percent(top + 6, VIEW.height), height: percent(BASE - top - 6, VIEW.height), animationDelay: `${i * 0.8}s` }}>
          <span className="absolute bottom-0 inset-x-0 aspect-square rounded-full" style={{ background: 'var(--wax-drip)', border: '1px solid var(--wax-shade)' }} />
        </div>
      ))}
      {lit && (
        <div className="candle-flame absolute" style={{ left: percent(104 - FLAME.width / 2, VIEW.width), width: percent(FLAME.width, VIEW.width), top: percent(flameTop, VIEW.height), height: percent(FLAME.height, VIEW.height) }}>
          <Flame id={id} />
        </div>
      )}
    </div>
  );
};
