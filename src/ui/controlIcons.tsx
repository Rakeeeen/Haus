import React from 'react';
import { ICON_STROKE_LINECAP, ICON_STROKE_LINEJOIN } from '@/ui/icons';

/**
 * The timer's controls, as solid shapes anyone reads at a glance. Plain on purpose, not in the hand of Haus's other icons:
 * these stand alone with no words under them (his ask).
 */
const solid = (children: React.ReactNode): React.FC<{ size?: number; className?: string }> => ({ size = 24, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinecap={ICON_STROKE_LINECAP} strokeLinejoin={ICON_STROKE_LINEJOIN} className={className} aria-hidden="true">{children}</svg>
);

export const ControlPlay = solid(<path d="M8 5.5v13l10.5-6.5z" />);
export const ControlPause = solid(<><rect x="6.5" y="5" width="3.6" height="14" rx="1.2" /><rect x="13.9" y="5" width="3.6" height="14" rx="1.2" /></>);
/** Finished: a flag planted. */
export const ControlFinish = solid(<><path d="M6 3.5v17" strokeWidth="2.2" /><path d="M7.5 4.8h11l-2.6 4 2.6 4h-11z" /></>);
/** Back to the start: a circle's arrow. */
export const ControlRestart = solid(<><path d="M5.2 12a6.8 6.8 0 1 0 2-4.8" fill="none" strokeWidth="2.4" /><path d="M4.6 4.2v4.6h4.6z" /></>);
/** A break: a cup with its steam. */
export const ControlBreak = solid(<><path d="M5 10h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" /><path d="M16 11.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5v3M12.5 3.5v3" fill="none" strokeWidth="2" /></>);
export const ControlSkip = solid(<><path d="M5 6v12l7.5-6z" /><path d="M13 6v12l7.5-6z" /></>);
