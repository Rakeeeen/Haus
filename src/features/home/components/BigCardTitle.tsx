import React from 'react';

/** The silver name at the top of the big card. */
export const BigCardTitle: React.FC<{ children: string }> = ({ children }) => (
  <h2 className="big-card-title text-silver text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight">{children}</h2>
);

/** The big card's top row: its name, and its hand-drawn icon centred on the name's line (not on its top edge: the
 *  name's line is taller than the icon, so top-aligned the icon sat above the letters). */
export const BigCardHeader = React.forwardRef<HTMLDivElement, { title: string; icon: React.ReactNode }>(({ title, icon }, ref) => (
  <div ref={ref} className="flex justify-between items-center">
    <BigCardTitle>{title}</BigCardTitle>
    <div className="shrink-0 text-ink">{icon}</div>
  </div>
));
BigCardHeader.displayName = 'BigCardHeader';
