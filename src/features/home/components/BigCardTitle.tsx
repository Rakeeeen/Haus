import React, { useMemo } from 'react';
import { inkBox } from '@/ui/inkBox';
import type { SketchIcon } from '@/ui/sketchIcons.data';

/** The title's type, which the icon beside it is measured in too. */
const TITLE_SIZE = 'text-3xl sm:text-4xl lg:text-5xl';
/** How tall the title's tall letters stand above its line, in its own ems (Thmanyah's alef; a capital in English is close). */
const LETTERS = 0.76;
/** A wide drawing (the bowl) may be this much wider than it is tall before its width is what is fitted. */
const WIDEST = 1.3;

/** The silver name at the top of the big card. */
const BigCardTitle: React.FC<{ children: string }> = ({ children }) => (
  <h2 className={`big-card-title text-silver ${TITLE_SIZE} font-black tracking-tight`}>{children}</h2>
);

/**
 * The drawing cut to its ink and stood on the title's line, as tall as its letters: the box is given to the row's baseline
 * (an empty box's baseline is its bottom), and the drawing inside is scaled and shifted until its ink fills it.
 */
const Fitted: React.FC<{ drawing: SketchIcon; icon: (size: string) => React.ReactNode }> = ({ drawing, icon }) => {
  const { x0, y0, x1, y1 } = useMemo(() => inkBox(drawing), [drawing]);
  const unit = LETTERS / Math.max(y1 - y0, (x1 - x0) / WIDEST); // ems for one unit of the 1000 canvas
  const em = (units: number) => `${(units * unit).toFixed(4)}em`;
  return (
    <div className={`${TITLE_SIZE} relative shrink-0 text-ink leading-none`} style={{ width: em(x1 - x0), height: `${LETTERS}em` }}>
      {/* A physical left: the drawing is not mirrored with the page. A grid, so an icon that is an inline box (one with a
          moving part) isn't dropped by its text baseline. */}
      <div className="grid" style={{ position: 'absolute', left: em(-x0), bottom: em(y1 - 1000), width: em(1000), height: em(1000) }}>{icon(em(1000))}</div>
    </div>
  );
};

/** The big card's top row: its name, and its hand-drawn icon on the same line and the same height as the letters. */
export const BigCardHeader = React.forwardRef<HTMLDivElement, { title: string; drawing: SketchIcon; icon: (size: string) => React.ReactNode }>(({ title, drawing, icon }, ref) => (
  <div ref={ref} className="flex justify-between items-baseline">
    <BigCardTitle>{title}</BigCardTitle>
    <Fitted drawing={drawing} icon={icon} />
  </div>
));
BigCardHeader.displayName = 'BigCardHeader';
