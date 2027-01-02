import React from 'react';
import { ORANGE_INK, PURPLE_INK, strokeOf } from '@/ui/markerStroke';

const STROKES = { purple: { backgroundImage: strokeOf(PURPLE_INK) }, orange: { backgroundImage: strokeOf(ORANGE_INK) } };

/** Words under a highlighter pen of the pages, exactly as wide as they are: purple, or orange for what waits today. */
export const Highlight: React.FC<{ on: boolean; ink?: keyof typeof STROKES; children: React.ReactNode }> = ({ on, ink = 'purple', children }) => (
  on ? <mark className="marked" style={STROKES[ink]}>{children}</mark> : <>{children}</>
);
