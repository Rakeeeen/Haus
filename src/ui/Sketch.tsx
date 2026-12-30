// audit-disable-file index-key -- a drawing's layers and strokes never move

import React, { useEffect } from 'react';
import { boilSpeed, joinBoil } from '@/ui/boilClock';
import { inkHint } from '@/ui/inkHint';
import { fetchRedraws, useRedraws } from '@/ui/redraws';
import type { Layers } from '@/ui/sketchIcons.data';

/**
 * Renders the hand-drawn icons (scripts/illustrations → sketchIcons.data.ts): a thick ink line over flat paper shapes, one
 * part of them lit. Paper is --icon-paper, the lit part --icon-lit, and ink follows the text colour, so all follow the theme.
 */
const Sketch: React.FC<{ layers: Layers }> = ({ layers }) => (
  <>
    {layers.map(([paper, ink, lit], i) => (
      <React.Fragment key={i}>
        <g fill="var(--icon-paper)">{paper.map((d, j) => <path key={j} d={d} />)}</g>
        {lit && <g fill="var(--icon-lit)">{lit.map((d, j) => <path key={j} d={d} />)}</g>}
        <g fill="currentColor" className="sketch-ink">{ink.map((d, j) => <path key={j} d={d} />)}</g>
      </React.Fragment>
    ))}
  </>
);

/**
 * The "line boil" of a hand-drawn film: three slightly different redraws, one showing at a time. Which one shows is decided by
 * one clock for the whole page (ui/boilClock.ts) through attributes on <html>, and the CSS (global.css, "Hand-drawn icons")
 * shows it — nothing here animates. `cycle` is how long all three take, in seconds (it picks one of three speeds); `paused`
 * holds the first drawing still.
 */
export const Boil: React.FC<{ frames: readonly Layers[]; cycle?: number; paused?: boolean }> = ({
  frames, cycle = 0.75, paused = false,
}) => {
  const redraws = useRedraws(frames);
  useEffect(() => {
    if (paused) return undefined;
    fetchRedraws();
    return joinBoil();
  }, [paused]);
  // With one drawing there is nothing to turn through: it is left showing.
  const speed = paused || redraws.length === 1 ? undefined : boilSpeed(cycle);
  return (
    <g className="sketch-boil-set">
      {redraws.map((layers, i) => (
        <g key={i} className="sketch-boil" data-f={i} data-t={speed}>
          <Sketch layers={layers} />
        </g>
      ))}
    </g>
  );
};

/** The drawings' usual ink, in canvas units (ui/inkHint). */
const INK = 50;

/** `viewBox` crops the 1000-unit canvas to what is drawn, for an icon that is tall and thin. */
export const SketchSvg: React.FC<{ size: number | string; viewBox?: string; className?: string; children: React.ReactNode }> = ({ size, viewBox = '0 0 1000 1000', className, children }) => (
  <svg width={viewBox === '0 0 1000 1000' ? size : '100%'} height={size} viewBox={viewBox} className={className} aria-hidden="true" overflow="visible"
    style={{ '--ink-hint': `${inkHint(size, INK)}px` } as React.CSSProperties}>
    {children}
  </svg>
);
