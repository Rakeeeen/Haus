import React, { useId, useRef } from 'react';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { BOWLART_ICON, BOWLWIDE_ICON, type Layers, type SketchIcon } from '@/ui/sketchIcons.data';
import { useMediaQuery } from '@/ui/useElementHeight';
import { BowlSky, MoonInWater } from '@/shared/water/BowlNight';
import { useWaterWave } from '@/shared/water/useWaterWave';

/**
 * The two shapes of the big bowl: wide and open across a computer's card, deeper on a phone. Each drawing's paper (the empty
 * bowl) and ink are kept apart, since the water goes between them; `sky` is the room over it for the night's moon.
 */
const shapeOf = (art: SketchIcon, shape: { day: string; night: string; brim: [number, number, number]; moon: string; sky: string }) => ({
  ...shape,
  art,
  water: art.water!,
  paper: [art.frames[0].map(([paper, , lit]) => [paper, [], lit] as const)] as readonly Layers[],
  ink: [art.frames[0].map(([, ink]) => [[], ink] as const)] as readonly Layers[],
});
const WIDE = shapeOf(BOWLWIDE_ICON, { day: '0 24 1000 384', night: '0 -66 1000 474', brim: [90, 432, 40], moon: 'translate(590 250) scale(.1 -.08)', sky: 'translate(0 -22) scale(1 .8)' });
const TALL = shapeOf(BOWLART_ICON, { day: '10 64 980 676', night: '10 -96 980 836', brim: [150, 368, 48], moon: 'translate(560 430) scale(.17 -.13)', sky: '' });

/**
 * The day's water in an old drinking bowl. It fills with each glass up to the brim at the goal, moves when poured and when
 * the cursor crosses it, and its zigzag shows through the water in the card's own colour. The bowl itself stands still.
 * `night`, once water is closed, dims it under the new moon, which lies in the water.
 */
export const WaterBowl: React.FC<{ glasses: number; goal: number; night: boolean; label: string; className?: string; style?: React.CSSProperties }> = ({
  glasses, goal, night, label, className = '', style,
}) => {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const phone = useMediaQuery('(max-width: 639px)');
  const { art, water, paper, ink, day, night: dark, brim: [brimY, brimX, brimRise], moon, sky } = phone ? TALL : WIDE;
  const front = useRef<SVGPathElement>(null);
  const back = useRef<SVGPathElement>(null);
  const cut = useRef<SVGPathElement>(null);
  const share = goal > 0 ? glasses / goal : 0;
  const stir = useWaterWave(water, share, (near, far) => {
    front.current?.setAttribute('d', near);
    cut.current?.setAttribute('d', near);
    back.current?.setAttribute('d', far);
  });
  const empty = glasses <= 0;
  const brimming = share >= 1 && !night;

  return (
    <div
      role="img"
      aria-label={label}
      className={`text-ink touch-pan-y ${className}`}
      style={style}
      onPointerMove={(e) => stir((e.clientX - e.currentTarget.getBoundingClientRect().left) / e.currentTarget.clientWidth)}
    >
      <SketchSvg size="100%" viewBox={night ? dark : day} className="block w-full h-auto">
        <defs>
          <clipPath id={`${id}-bowl`}><path d={art.inside} /></clipPath>
          <clipPath id={`${id}-water`}><path ref={cut} /></clipPath>
        </defs>
        <Boil frames={paper} paused />
        <g clipPath={`url(#${id}-bowl)`} fill="currentColor" className={empty ? 'hidden' : night ? 'opacity-30' : ''}>
          <path ref={back} opacity={0.34} />
          <path ref={front} />
        </g>
        {/* Brimming at the goal: the water is seen across the mouth. */}
        {brimming && <ellipse cx={500} cy={brimY} rx={brimX} ry={brimRise} fill="currentColor" opacity={0.7} />}
        {night && !empty && (
          <g clipPath={`url(#${id}-bowl)`}><g clipPath={`url(#${id}-water)`}><MoonInWater transform={moon} /></g></g>
        )}
        <Boil frames={ink} paused />
        <Boil frames={art.parts.band} paused />
        {!empty && !night && (
          <g clipPath={`url(#${id}-water)`} className="bowl-under"><Boil frames={art.parts.band} paused /></g>
        )}
        {night && <g transform={sky}><BowlSky /></g>}
      </SketchSvg>
    </div>
  );
};
