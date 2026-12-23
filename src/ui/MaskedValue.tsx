import React, { useState } from 'react';
import { Mashrabiya } from '@/ui/Mashrabiya';

const SIDES = { start: 'justify-start', end: 'justify-end', 'start-center-phone': 'justify-start max-sm:justify-center' } as const;

/**
 * An amount behind a shut mashrabiya until the pointer is over it (or it is pressed, on a phone). The hidden amount still
 * takes its room, so nothing moves when it shows, and the screen is the same size whatever stands behind it. `align` puts it
 * against a side (`end` for amounts that sit flush right). Nothing moves while it is shut.
 */
export const MaskedValue: React.FC<{ children: React.ReactNode; className?: string; disabled?: boolean; align?: keyof typeof SIDES }> = ({ children, className = '', disabled = false, align = 'start' }) => {
  const [revealed, setRevealed] = useState(false);
  if (disabled) return <span className={className}>{children}</span>;
  return (
    <span className={`relative inline-block cursor-pointer select-none ${className}`} onMouseEnter={() => setRevealed(true)} onMouseLeave={() => setRevealed(false)}>
      <span aria-hidden className={`absolute inset-0 flex items-center pointer-events-none transition-opacity duration-300 ${revealed ? 'delay-150' : ''} ${SIDES[align]}`} style={{ opacity: revealed ? 0 : 1 }}>
        <Mashrabiya open={revealed} />
      </span>
      <span className="transition-opacity duration-300" style={{ opacity: revealed ? 1 : 0 }}>{children}</span>
    </span>
  );
};
