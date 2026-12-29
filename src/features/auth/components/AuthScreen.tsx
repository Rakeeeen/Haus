import React from 'react';
import { hasOverlayTitleBar } from '@/lib/desktopShell';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { LOCK_ICON } from '@/ui/sketchIcons.data';

/** A screen that stands before the system: one card in the middle, a hand-drawn mark, a silver title, then what to do. */
export const AuthScreen: React.FC<{
  title: React.ReactNode;
  /** The mark over the title; the lock when not given. */
  mark?: React.ReactNode;
  /** The room under the title: more where a button follows it straight away, less where a sentence does. */
  gap?: 'mb-3' | 'mb-4' | 'mb-6' | 'mb-10';
  /** What sits outside the card, in the screen's top corner (a theme switch). */
  corner?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, mark, gap = 'mb-4', corner, children }) => (
  <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
    {/* The Mac app's window buttons stand at the top left in any language (there Arabic's line end is too): the right corner
        then. Above the strip that drags the window, or its top edge would not be pressed. */}
    {corner && <div className={`absolute top-5 z-40 ${hasOverlayTitleBar() ? '' : 'end-5'}`} style={hasOverlayTitleBar() ? { right: '1.25rem' } : undefined}>{corner}</div>}
    <div className="w-full max-w-md card p-10 md:p-12 relative z-10 text-center">
      <div className="flex justify-center mb-8 text-ink">
        {mark ?? <SketchSvg size={52}><Boil frames={LOCK_ICON.frames} /></SketchSvg>}
      </div>
      <h1 className={`text-silver mx-auto text-3xl font-black uppercase tracking-tight ${gap}`}>{title}</h1>
      {children}
    </div>
  </div>
);
