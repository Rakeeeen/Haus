import React, { useId, useRef } from 'react';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { BOWLART_ICON, BOWLWIDE_ICON, type Layers, type SketchIcon } from '@/ui/sketchIcons.data';
import { useMediaQuery } from '@/ui/useElementHeight';
import { useWaterWave } from '@/shared/water/useWaterWave';

/**
 * The two shapes of the big bowl: wide and open across a computer's card, deeper on a phone. Each drawing's paper (the empty
 * bowl) and ink are kept apart, since the water goes between them.
 */
const shapeOf = (art: SketchIcon, shape: { view: string; brim: [number, number, number] }) => ({
  ...shape,
  art,
  water: art.water!,
  paper: [art.frames[0].map(([paper, , lit]) => [paper, [], lit] as const)] as readonly Layers[],
  ink: [art.frames[0].map(([, ink]) => [[], ink] as const)] as readonly Layers[],
});
const WIDE = shapeOf(BOWLWIDE_ICON, { view: '0 24 1000 384', brim: [90, 432, 40] });
const TALL = shapeOf(BOWLART_ICON, { view: '10 64 980 676', brim: [150, 368, 48] });

/**
 * The day's water in an old drinking bowl. It fills with each glass up to the brim at the goal, moves when poured and when
 * the cursor crosses it, and its zigzag shows through the water in the card's own colour. The bowl itself stands still.
 */
export const WaterBowl: React.FC<{ glasses: number; goal: number; label: string; className?: string; style?: React.CSSProperties }> = ({
  glasses, goal, label, className = '', style,
}) => {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const phone = useMediaQuery('(max-width: 639px)');
  const { art, water, paper, ink, view, brim: [brimY, brimX, brimRise] } = phone ? TALL : WIDE;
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
  const brimming = share >= 1;

  return (
    <div
      role="img"
      aria-label={label}
      className={`text-ink touch-pan-y ${className}`}
      style={style}
      onPointerMove={(e) => stir((e.clientX - e.currentTarget.getBoundingClientRect().left) / e.currentTarget.clientWidth)}
    >
      <SketchSvg size="100%" viewBox={view} className="block w-full h-auto">
        <defs>
          <clipPath id={`${id}-bowl`}><path d={art.inside} /></clipPath>
          <clipPath id={`${id}-water`}><path ref={cut} /></clipPath>
        </defs>
        <Boil frames={paper} paused />
        <g clipPath={`url(#${id}-bowl)`} fill="currentColor" className={empty ? 'hidden' : ''}>
          <path ref={back} opacity={0.34} />
          <path ref={front} />
        </g>
        {/* Brimming at the goal: the water is seen across the mouth. */}
        {brimming && <ellipse cx={500} cy={brimY} rx={brimX} ry={brimRise} fill="currentColor" opacity={0.7} />}
        <Boil frames={ink} paused />
        <Boil frames={art.parts.band} paused />
        {!empty && (
          <g clipPath={`url(#${id}-water)`} className="bowl-under"><Boil frames={art.parts.band} paused /></g>
        )}
      </SketchSvg>
    </div>
  );
};
