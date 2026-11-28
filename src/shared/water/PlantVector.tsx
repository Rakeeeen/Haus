import React from 'react';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { PLANT_ICON } from '@/ui/sketchIcons.data';
import { plantGrowth } from '@/domain/waterPlant';

/** Where things grow from, on the icons' 1000 square (scripts/illustrations/shapes.py). */
const SOIL = '500px 636px';
const LOW = '500px 540px';
const HIGH = '500px 440px';
const TIP = '500px 224px';
/** The bud and the flower are green, as deep and warm as the system's purple. */
const FLOWER = 'var(--bloom)';

/** A part that is either out or not: it pops from its place on the system's spring, and never moves otherwise. */
const Part: React.FC<{ name: 'low' | 'high' | 'sprout' | 'bud' | 'bloom'; at: string; out: boolean; fill?: string }> = ({ name, at, out, fill }) => (
  <g className="plant-part" style={{ transformOrigin: at, transform: out ? 'none' : 'scale(0) rotate(-35deg)', opacity: out ? 1 : 0, ...(fill ? { '--icon-paper': fill } : {}) } as React.CSSProperties}>
    <Boil frames={PLANT_ICON.parts[name]} />
  </g>
);

/**
 * WATER's plant, drawn like the other icons: with each glass its stem grows and its top rides up, leaves come out on the
 * way, and it flowers at the goal. Only a change moves it.
 */
export const PlantVector: React.FC<{ size?: number; fillLevel?: number }> = ({ size = 24, fillLevel = 0.5 }) => {
  const { stem, drop, lowLeaf, highLeaf, head } = plantGrowth(fillLevel);
  return (
    <SketchSvg size={size}>
      <g className="plant-grow" style={{ transformOrigin: SOIL, transform: `scaleY(${stem})` }}>
        <Boil frames={PLANT_ICON.parts.stem} />
      </g>
      <Part name="low" at={LOW} out={lowLeaf} />
      <Part name="high" at={HIGH} out={highLeaf} />
      <g className="plant-grow" style={{ transform: `translateY(${drop}px)` }}>
        <Part name="sprout" at={TIP} out={head === 'sprout'} />
        <Part name="bud" at={TIP} out={head === 'bud'} fill={FLOWER} />
        <Part name="bloom" at={TIP} out={head === 'bloom'} fill={FLOWER} />
      </g>
      <Boil frames={PLANT_ICON.frames} />
    </SketchSvg>
  );
};
