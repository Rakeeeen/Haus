import React, { useId } from 'react';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { BOWL_ICON } from '@/ui/sketchIcons.data';
import { bowlLevel, waterPath } from '@/shared/water/bowlWater';

const WATER = BOWL_ICON.water!;
const FLAT = Array<number>(29).fill(0);

/**
 * WATER's icon: the old drinking bowl, filled as far as the day has got (`fillLevel`, 0 to 1). Each change sets its water
 * swinging once before it settles (global.css, "Water's bowl"). `still` holds the line boil, for a row of many.
 */
export const BowlIcon: React.FC<{ size?: number | string; fillLevel?: number; still?: boolean }> = ({ size = 24, fillLevel = 0.5, still = false }) => {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const share = Math.min(1, Math.max(0, fillLevel));
  return (
    <SketchSvg size={size}>
      <defs><clipPath id={id}><path d={BOWL_ICON.inside} /></clipPath></defs>
      <Boil frames={BOWL_ICON.frames} paused={still} />
      {share > 0 && (
        <g clipPath={`url(#${id})`} fill="currentColor">
          <path key={share} className="bowl-slosh" d={waterPath(WATER, bowlLevel(WATER, share), FLAT, 1)} />
        </g>
      )}
    </SketchSvg>
  );
};
