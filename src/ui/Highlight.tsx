import React from 'react';
import { PURPLE_INK, strokeOf } from '@/ui/markerStroke';

const STROKE = { backgroundImage: strokeOf(PURPLE_INK) };

/** Words under the purple highlighter pen of the pages, exactly as wide as they are. */
export const Highlight: React.FC<{ on: boolean; children: React.ReactNode }> = ({ on, children }) => (
  on ? <mark className="marked" style={STROKE}>{children}</mark> : <>{children}</>
);
