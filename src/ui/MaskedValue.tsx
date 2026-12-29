import React, { useRef, useState } from 'react';
import { Mashrabiya } from '@/ui/Mashrabiya';

const SIDES = { start: 'justify-start', end: 'justify-end', 'start-center-phone': 'justify-start max-sm:justify-center' } as const;

/**
 * An amount behind a shut mashrabiya until the pointer is over it. A finger has no «over»: its first press only opens the
 * screen, and does not also press what the amount sits on (a bank's row, a card) — unless `pressThrough`: on a Home strip's
 * figure the press still opens the card. The hidden amount still takes its room, so nothing moves when it shows, and the screen is the
 * same size whatever stands behind it. `align` puts it against a side (`end` for amounts that sit flush right). Nothing moves
 * while it is shut.
 */
export const MaskedValue: React.FC<{ children: React.ReactNode; className?: string; disabled?: boolean; align?: keyof typeof SIDES; pressThrough?: boolean }> = ({
  children, className = '', disabled = false, align = 'start', pressThrough = false,
}) => {
  const [revealed, setRevealed] = useState(false);
  const openingOnly = useRef(false);
  if (disabled) return <span className={className}>{children}</span>;
  return (
    <span
      className={`relative inline-block cursor-pointer select-none ${className}`}
      onMouseEnter={() => setRevealed(true)}
      onMouseLeave={() => setRevealed(false)}
      // Read as the finger lands: the phone's imitation «mouse over» only comes after it lifts.
      onPointerDown={(e) => { openingOnly.current = !pressThrough && e.pointerType !== 'mouse' && !revealed; }}
      onClick={(e) => {
        if (!openingOnly.current) return;
        openingOnly.current = false;
        e.preventDefault();
        e.stopPropagation();
        setRevealed(true);
      }}
    >
      <span aria-hidden className={`absolute inset-0 flex items-center pointer-events-none transition-opacity duration-300 ${revealed ? 'delay-150' : ''} ${SIDES[align]}`} style={{ opacity: revealed ? 0 : 1 }}>
        <Mashrabiya open={revealed} />
      </span>
      <span className="transition-opacity duration-300" style={{ opacity: revealed ? 1 : 0 }}>{children}</span>
    </span>
  );
};
