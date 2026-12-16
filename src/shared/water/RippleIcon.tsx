import React from 'react';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { RIPPLE_ICON } from '@/ui/sketchIcons.data';

/** Where the rings are centred, on the icons' 1000 square (scripts/illustrations/shapes.py). */
const INNER_AT = '500px 700px';
const OUTER_AT = '500px 714px';

/**
 * WATER's icon, drawn like the other icons: a drop falling into water and the two rings it sends out. The rings open wider as
 * the day's glasses add up (`fillLevel`, 0 to 1), and each change drops the drop again and sends the rings out once more,
 * overshooting and settling like water (global.css, "Water's ripple").
 */
export const RippleIcon: React.FC<{ size?: number; fillLevel?: number }> = ({ size = 24, fillLevel = 0.5 }) => {
  const spread = 0.7 + 0.3 * Math.min(1, Math.max(0, fillLevel));
  return (
    <SketchSvg size={size}>
      <g className="ripple-spread" style={{ transformOrigin: INNER_AT, transform: `scale(${spread})` }}>
        <g key={`outer-${fillLevel}`} className="ripple-ring ripple-ring-outer" style={{ transformOrigin: OUTER_AT }}>
          <Boil frames={RIPPLE_ICON.parts.outer} />
        </g>
        <g key={`inner-${fillLevel}`} className="ripple-ring" style={{ transformOrigin: INNER_AT }}>
          <Boil frames={RIPPLE_ICON.parts.inner} />
        </g>
      </g>
      <g key={`drop-${fillLevel}`} className="ripple-drop">
        <Boil frames={RIPPLE_ICON.frames} />
      </g>
    </SketchSvg>
  );
};
