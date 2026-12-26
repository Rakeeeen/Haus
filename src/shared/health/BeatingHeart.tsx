import React, { useId } from 'react';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { ANATOMY_ICON } from '@/ui/sketchIcons.data';

/** The ventricles' top and bottom on the drawing: what the day's fill rises between. */
const TOP = 348;
const BOTTOM = 914;

/**
 * The heart, poured full as far as the day is met (`fill`, 0 to 1). The stage beats it as his does: the whole drawing is
 * scaled as one box, never redrawn.
 */
export const BeatingHeart: React.FC<{ fill: number; label: string }> = ({ fill, label }) => {
  const clip = useId().replace(/[^a-zA-Z0-9]/g, '');
  const surface = BOTTOM - (BOTTOM - TOP) * fill;
  return (
    <div data-heart role="img" aria-label={label} className="w-full h-full text-ink will-change-transform" style={{ transformOrigin: '52% 64%' }}>
      <SketchSvg size="100%">
        <defs><clipPath id={clip}><path d={ANATOMY_ICON.inside} /></clipPath></defs>
        <Boil frames={ANATOMY_ICON.frames} />
        <g clipPath={`url(#${clip})`}>
          <rect x="0" width="1000" height="1000" fill="var(--sepia-mark)" opacity="0.88" style={{ transform: `translateY(${surface}px)`, transition: 'transform 1.2s var(--spring)' }} />
        </g>
        <Boil frames={ANATOMY_ICON.parts.over} />
      </SketchSvg>
    </div>
  );
};
