import { isLight } from '@/lib/performanceMode';
import React from 'react';
import { ARROW_ICON, CHEER_ICON, FINANCE_ICON, FOCUS_ICON, TASKS_ICON, HEALTH_ICON, TIME_ICON } from '@/ui/sketchIcons.data';
import { Boil, SketchSvg } from '@/ui/Sketch';
import type { Layers } from '@/ui/sketchIcons.data';
import { ICON_STROKE_LINEJOIN } from '@/ui/icons';
import { monthRings } from '@/domain/fingerprint';

/**
 * Purely presentational pieces for the Home screen: the privacy-blur value
 * mask, the dot-matrix section icons, and the monthly "fingerprint" chart.
 * No app state — just props in, SVG out.
 */

// Priority indicator — a hand-drawn arrow pointing at the card that matters now, with the
// same line boil as the section icons.
export const SidebarActiveVector: React.FC = () => (
  <SketchSvg size={22} className="text-ink-soft">
    <Boil frames={ARROW_ICON.frames} />
  </SketchSvg>
);

// ─── Section icons ──────────────────────────────────────────────────────────
// Hand-drawn, like the illustrations (see scripts/illustrations): a thick ink line over a flat
// paper shape set a little off it. Each is drawn three times, slightly differently, and the
// three are flicked through four times a second, the "line boil" of a hand-drawn animation.
// Whatever the old dotted icon showed is still shown: the
// stopwatch hand turns while a session runs, the clock tells the time.
// size=20 → small card   size=36 → big card corner

/** A still drawing with one part moving over it, on a layer of its own (only that layer is moved, nothing is redrawn). */
const Layered: React.FC<{ size: number | string; still: readonly Layers[]; moving: readonly Layers[]; paused?: boolean; className?: string; style?: React.CSSProperties }> = ({ size, still, moving, paused, className = '', style }) => (
  <span className="relative inline-block align-middle" style={{ width: size, height: size }}>
    <SketchSvg size={size} className="block"><Boil frames={still} /></SketchSvg>
    <span className={`absolute inset-0 ${className}`} style={{ ...style, animationPlayState: paused ? 'paused' : 'running' }}>
      <SketchSvg size={size} className="block"><Boil frames={moving} /></SketchSvg>
    </span>
  </span>
);

// FOCUS — a stopwatch whose hand turns; paused=true stops it where it is.
export const FocusVector: React.FC<{ size?: number | string; paused?: boolean }> = ({ size = 20, paused = false }) => (
  <Layered size={size} still={FOCUS_ICON.frames} moving={FOCUS_ICON.parts.hand} paused={paused || isLight()}
    style={{ transformOrigin: '50% 56%', animation: 'focusHandSpin 9s linear infinite' }} />
);

// FINANCE — a wallet; the note standing out of it slips down and back, slowly.
export const FinanceVector: React.FC<{ size?: number | string }> = ({ size = 20 }) => (
  <Layered size={size} still={FINANCE_ICON.frames} moving={FINANCE_ICON.parts.note} className="sketch-float" />
);

// TASKS — a sheet with its first line ticked.
export const TasksVector: React.FC<{ size?: number | string }> = ({ size = 20 }) => (
  <SketchSvg size={size}>
    <Boil frames={TASKS_ICON.frames} />
  </SketchSvg>
);

// HEALTH — a heart with its beat running across it.
export const HealthVector: React.FC<{ size?: number | string }> = ({ size = 20 }) => (
  <SketchSvg size={size}>
    <Boil frames={HEALTH_ICON.frames} />
  </SketchSvg>
);

// CHEER — an apple for good news (an apple a day).
export const CheerVector: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <SketchSvg size={size}>
    <Boil frames={CHEER_ICON.frames} />
  </SketchSvg>
);

// TIME — a clock showing the real time, re-read every half minute.
export const TimeVector: React.FC<{ size?: number | string }> = ({ size = 20 }) => {
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  const minuteDeg = now.getMinutes() * 6;
  const hourDeg = (now.getHours() % 12) * 30 + now.getMinutes() / 2;
  return (
    <SketchSvg size={size}>
      <Boil frames={TIME_ICON.frames} />
      <g transform={`rotate(${hourDeg} 500 545)`}><Boil frames={TIME_ICON.parts.hour} /></g>
      <g transform={`rotate(${minuteDeg} 500 545)`}><Boil frames={TIME_ICON.parts.minute} /></g>
    </SketchSvg>
  );
};


// ─── Monthly Fingerprint ────────────────────────────────────────────────────
/** Water as a filled shape, focus as a purple line, over a paper disc set off them like the hand-drawn icons. */
export const MonthFingerprint: React.FC<{
  monthKey: string;
  days: Record<string, { water: number; focus: number }>;
  /** The year's longest focus in a day, which a full focus reach stands for. */
  focusFull: number;
  size?: number;
}> = ({ monthKey, days, focusFull, size = 72 }) => {
  const centre = size / 2, radius = size * 0.48;
  const rings = monthRings(monthKey, days, focusFull, centre, radius);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ overflow: 'visible' }} aria-hidden="true">
      <circle cx={centre + size * 0.04} cy={centre + size * 0.04} r={radius * 0.66} fill="var(--icon-paper)" />
      <path d={rings.water} fill="currentColor" fillOpacity={0.14} stroke="currentColor" strokeOpacity={0.8} strokeWidth={1.2} strokeLinejoin={ICON_STROKE_LINEJOIN} />
      <path d={rings.focus} fill="none" stroke="var(--sepia-mark)" strokeWidth={1.4} strokeLinejoin={ICON_STROKE_LINEJOIN} />
    </svg>
  );
};
