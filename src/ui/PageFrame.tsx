import React, { useEffect, useState } from 'react';

/** How wide the last screen shown was: the next one starts from there and eases to its own width. */
let lastWide = false;

/**
 * The page every screen sits in: its margins, type and column. `wide` lets the column (`max-w-page`) run the whole window;
 * changing it, or coming from a screen of the other width, is eased (global.css, "A screen's width").
 */
export const PageFrame: React.FC<{ className?: string; wide?: boolean; children: React.ReactNode }> = ({ className = '', wide = false, children }) => {
  const [shown, setShown] = useState(lastWide);
  useEffect(() => {
    lastWide = wide;
    // Two frames: the old width has to be drawn once before the new one can be eased to from it.
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => setShown(wide)); });
    return () => cancelAnimationFrame(frame);
  }, [wide]);
  return (
    <div
      style={{ '--container-page': shown ? 'var(--wide-page)' : '87.5rem' } as React.CSSProperties}
      data-wide={shown || undefined}
      className={`page-frame min-h-screen text-ink py-6 md:py-12 px-6 md:px-12 lg:px-20 font-sans-main flex flex-col max-sm:pb-20 ${className}`}
    >
      {children}
    </div>
  );
};
