import React from 'react';

/**
 * One part of a guest's page: its name, what sums it up at the other end, and what it holds. A `box` is one of the equal
 * squares: one size whatever is in it, so the page never moves as it fills; what doesn't fit scrolls inside.
 */
export const Section: React.FC<{ title: string; figure?: string; box?: boolean; children: React.ReactNode }> = ({ title, figure, box = false, children }) => (
  <section className={`card !p-4 sm:!p-6 flex flex-col gap-4 ${box ? 'h-[28rem] min-w-0' : ''}`}>
    <header className="flex items-baseline justify-between gap-4">
      <h2 className="text-[20px] font-black text-ink">{title}</h2>
      {figure && <span className="font-mono-main text-[20px] font-black text-ink tabular-nums">{figure}</span>}
    </header>
    {children}
  </section>
);

/** What fills the rest of a box, scrolling when there is more. */
export const Fill: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col">{children}</div>
);

/** In a box whose figures can't be read. */
export const Unread: React.FC = () => <span aria-hidden className="flex-1 grid place-items-center text-[32px] text-ink-faint">—</span>;
