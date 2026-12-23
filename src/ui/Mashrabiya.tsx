import React, { useId } from 'react';
import { ICON_STROKE_LINEJOIN } from '@/ui/icons';

/** The window in its own units: two shutters side by side, a lattice of eight-pointed stars carved in each. */
const WIDTH = 48, HEIGHT = 20, HALF = WIDTH / 2;
const TILE = 8;
// An eight-pointed star is a square and the same square turned; the short strokes tie each star to its neighbours.
const STAR = 'M2 2H6V6H2ZM4 1.2L6.8 4L4 6.8L1.2 4ZM0 4H1.2M6.8 4H8M4 0V1.2M4 6.8V8';

const Shutter: React.FC<{ side: 'left' | 'right'; open: boolean; pattern: string }> = ({ side, open, pattern }) => (
  <svg
    viewBox={`0 0 ${HALF} ${HEIGHT}`} preserveAspectRatio="none" className="w-1/2 h-full overflow-visible"
    // It swings on its outer edge, towards whoever is looking.
    style={{ transformOrigin: side, transform: open ? `rotateY(${side === 'left' ? -92 : 92}deg)` : 'none', transition: 'transform 0.45s cubic-bezier(0.34, 1.2, 0.64, 1)' }}
  >
    <rect x="0.6" y="0.6" width={HALF - 1.2} height={HEIGHT - 1.2} rx="1.6" fill={`url(#${pattern})`} stroke="currentColor" strokeWidth="1.2" />
  </svg>
);

/** A carved wooden screen that lets the house see out without being seen: shut over an amount, open when asked. */
export const Mashrabiya: React.FC<{ open: boolean }> = ({ open }) => {
  const pattern = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <span className="flex" style={{ width: '2.6em', height: '1.08em', perspective: '14em' }}>
      <svg width="0" height="0" className="absolute">
        <pattern id={pattern} width={TILE} height={TILE} x="0" y="2" patternUnits="userSpaceOnUse">
          <path d={STAR} fill="none" stroke="currentColor" strokeWidth="0.55" strokeLinejoin={ICON_STROKE_LINEJOIN} />
        </pattern>
      </svg>
      <Shutter side="left" open={open} pattern={pattern} />
      <Shutter side="right" open={open} pattern={pattern} />
    </span>
  );
};
