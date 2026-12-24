import { useRef } from 'react';
import { useCustomCursor } from '@/ui/useCustomCursor';
import { ICON_STROKE_LINEJOIN } from '@/ui/icons';

const ARROW = 'M5.4 4.4L17.2 11.3L11.5 12.7L9.3 18.2L5.4 4.4Z';

/** Haus's own pointer. Mounted once (app/main), and seen only while `html[data-own-pointer]` says so (global.css). */
export const CustomCursor = () => {
  const cursorRef = useRef<HTMLDivElement>(null);
  useCustomCursor(cursorRef);

  return (
    // The real left in both languages (the mouse's x is measured from it), so it is a style, not a class that mirrors.
    <div ref={cursorRef} aria-hidden className="custom-cursor-wrapper fixed flex w-7 h-7 pointer-events-none will-change-transform z-[99999]" style={{ top: 0, left: 0 }}>
      {/* Fill follows the ink and the outline the paper, so both themes are right; round joins keep the tip soft. */}
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" className="custom-cursor-svg">
        <path d={ARROW} fill="var(--paper-dark)" stroke="var(--paper-dark)" strokeWidth={4.2} strokeLinejoin={ICON_STROKE_LINEJOIN} />
        <path d={ARROW} fill="var(--ink)" stroke="var(--ink)" strokeWidth={2.2} strokeLinejoin={ICON_STROKE_LINEJOIN} />
      </svg>
    </div>
  );
};
