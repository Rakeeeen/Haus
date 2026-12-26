import React from 'react';
import { ICON_STROKE_LINECAP } from '@/ui/icons';

/** The disc a vessel ends in: its drawing, ringed with as much of the day as is met. As large as `className` makes it. */
export const OrganDisc: React.FC<{ share: number; chosen?: boolean; className?: string; children: React.ReactNode }> = ({ share, chosen = false, className = 'w-[92px] h-[92px]', children }) => (
  <span className={`relative grid place-items-center shrink-0 rounded-full transition-colors ${chosen ? 'bg-paper-dark' : 'bg-paper'} ${className}`}>
    <svg viewBox="0 0 92 92" className="absolute inset-0 w-full h-full -rotate-90" fill="none" aria-hidden="true">
      <circle cx="46" cy="46" r="43" stroke="var(--ink)" strokeWidth={chosen ? 3 : 2} opacity={chosen ? 1 : 0.18} />
      <circle cx="46" cy="46" r="43" stroke="var(--sepia-mark)" strokeWidth="6" strokeLinecap={ICON_STROKE_LINECAP}
        pathLength={100} strokeDasharray={`${share * 100} 100`} opacity={share > 0 ? 1 : 0} />
    </svg>
    <span className="relative grid place-items-center text-ink w-[56%] h-[56%]">{children}</span>
  </span>
);
