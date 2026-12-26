import React from 'react';
import { pathOf, pointOn, type Curve } from '@/shared/health/curve';
import { ICON_STROKE_LINECAP } from '@/ui/icons';

const OUTLINE = 22;
const BORE = 14;
/** The drops of blood in a vessel, by their place along it: twelve unless it says how many it has room for. */
const dropsOf = (count = 12) => Array.from({ length: count }, (_, i) => (i + 1) / (count + 1));
const PHASES = [0, 1, 2, 3, 4, 5];

/** `fromHeart`: its curve begins at the heart, so its drops travel back along it. Blood always moves toward the heart here. */
export interface Vessel { key: string; curve: Curve; share: number; drops?: number; fromHeart?: boolean }
export interface Canvas { width: number; height: number }

/**
 * The vessels, each filled with purple as far as its share is met. Drawn a layer at a time (every wall, then every inside),
 * so where they leave the heart together they read as one trunk.
 */
const Tubes: React.FC<{ canvas: Canvas; vessels: readonly Vessel[] }> = ({ canvas, vessels }) => (
  <svg viewBox={`0 0 ${canvas.width} ${canvas.height}`} className="absolute inset-0 w-full h-full" fill="none" aria-hidden="true" strokeLinecap={ICON_STROKE_LINECAP}>
    {vessels.map(({ key, curve }) => <path key={key} d={pathOf(curve)} stroke="var(--ink)" strokeWidth={OUTLINE} />)}
    {vessels.map(({ key, curve }) => <path key={key} d={pathOf(curve)} stroke="var(--icon-lit)" strokeWidth={BORE} />)}
    {vessels.map(({ key, curve, share }) => share > 0 && <path key={key} d={pathOf(curve)} stroke="var(--sepia-mark)" strokeWidth={BORE} pathLength={100} strokeDasharray={`${share * 100} 100`} />)}
  </svg>
);

/**
 * Blood in the vessels: small squares lit one after another outward, a wave to each beat (`usePump`). The squares that light
 * together are one drawing on a box of its own, so the browser fades six boxes and redraws nothing (a square apiece,
 * animated, cost three quarters of the page's standing work in the Mac app).
 */
export const Vessels: React.FC<{ canvas: Canvas; vessels: readonly Vessel[]; className?: string }> = ({ canvas, vessels, className = '' }) => (
  <div className={`absolute inset-0 pointer-events-none ${className}`} dir="ltr">
    <Tubes canvas={canvas} vessels={vessels} />
    {PHASES.map((phase) => (
      <div key={phase} data-drops className="absolute inset-0 will-change-[opacity]" style={{ opacity: 0.15 }}>
        <svg viewBox={`0 0 ${canvas.width} ${canvas.height}`} className="w-full h-full" aria-hidden="true">
          {vessels.map(({ key, curve, drops, fromHeart }) => (fromHeart ? dropsOf(drops).reverse() : dropsOf(drops)).filter((_, i) => i % PHASES.length === phase).map((t) => {
            const [x, y] = pointOn(curve, t);
            return <rect key={`${key}-${t}`} x={x - 3} y={y - 3} width="6" height="6" fill="var(--paper-dark)" />;
          }))}
        </svg>
      </div>
    ))}
  </div>
);
