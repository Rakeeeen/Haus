import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { SPRING } from '@/ui/springPose';
import { ARROW_ICON, CHEER_ICON, FINANCE_ICON, FOCUS_ICON, TASKS_ICON, TIME_ICON, WATER_ICON } from '@/ui/sketchIcons.data';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { ICON_STROKE_LINECAP, ICON_STROKE_WIDTH, ICON_STROKE_LINEJOIN } from '@/ui/icons';
import { monthRings } from '@/domain/fingerprint';

/**
 * Purely presentational pieces for the Home screen: the privacy-blur value
 * mask, the dot-matrix section icons, and the monthly "fingerprint" chart.
 * No app state — just props in, SVG out.
 */

export const MaskedValue: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => {
  const [revealed, setRevealed] = useState(false);
  return (
    <span className={`relative inline-block cursor-pointer select-none ${className}`}
      onMouseEnter={() => setRevealed(true)}
      onMouseLeave={() => setRevealed(false)}
    >
      <span className="absolute inset-0 flex items-center justify-start max-sm:justify-center transition-opacity duration-200"
        style={{ opacity: revealed ? 0 : 1, pointerEvents: 'none' }}
        aria-hidden>
        <svg width="2.2em" height="0.8em" viewBox="0 0 44 14" fill="none">
          <style>{`@keyframes mvr{to{transform:rotate(360deg)}}@keyframes mvrr{to{transform:rotate(-360deg)}}`}</style>
          {[0,1,2].map(i => {
            const cx = 7 + i * 15, cy = 7, r = 4;
            const anim = i === 1 ? 'mvrr' : 'mvr';
            const seconds = 2 + i * 0.5;
            return (
              <g key={i} style={{ animation: `${anim} ${seconds}s linear infinite`, animationPlayState: revealed ? 'paused' : 'running', transformOrigin: `${cx}px ${cy}px`, opacity: 0.25 + i * 0.2 }}>
                <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke="currentColor" strokeWidth={ICON_STROKE_WIDTH} strokeLinecap={ICON_STROKE_LINECAP} />
                <line x1={cx - r * 0.5} y1={cy - r * 0.866} x2={cx + r * 0.5} y2={cy + r * 0.866} stroke="currentColor" strokeWidth={ICON_STROKE_WIDTH} strokeLinecap={ICON_STROKE_LINECAP} />
                <line x1={cx + r * 0.5} y1={cy - r * 0.866} x2={cx - r * 0.5} y2={cy + r * 0.866} stroke="currentColor" strokeWidth={ICON_STROKE_WIDTH} strokeLinecap={ICON_STROKE_LINECAP} />
              </g>
            );
          })}
        </svg>
      </span>
      <span className="transition-opacity duration-200" style={{ opacity: revealed ? 1 : 0 }}>
        {children}
      </span>
    </span>
  );
};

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
// Whatever the old dotted icon showed is still shown: the glass fills with the day's water,
// the stopwatch hand turns while a session runs, the clock tells the time.
// size=20 → small card   size=36 → big card corner

// WATER — a glass; fillLevel 0–1 is how full it is, and it fills on the system's spring.
// The water is the glass's inside moved (34, 30), so it spans y 166–896 and empty shows none.
export const WaterVector: React.FC<{ size?: number; fillLevel?: number }> = ({ size = 20, fillLevel = 0.5 }) => {
  const clipId = `water-${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const level = Math.min(1, Math.max(0, fillLevel));
  return (
    <SketchSvg size={size}>
      <defs>
        <clipPath id={clipId}>
          <motion.rect x={0} width={1000} height={1000} initial={false} animate={{ y: 896 - level * 730 }} transition={SPRING} />
        </clipPath>
      </defs>
      <path d={WATER_ICON.inside} fill="var(--icon-paper)" transform="translate(34 30)" clipPath={`url(#${clipId})`} />
      <Boil frames={WATER_ICON.frames} />
    </SketchSvg>
  );
};

// FOCUS — a stopwatch whose hand turns; paused=true stops it where it is.
export const FocusVector: React.FC<{ size?: number; paused?: boolean }> = ({ size = 20, paused = false }) => (
  <SketchSvg size={size}>
    <Boil frames={FOCUS_ICON.frames} />
    <g style={{ transformOrigin: '480px 540px', animation: 'focusHandSpin 9s linear infinite', animationPlayState: paused ? 'paused' : 'running' }}>
      <Boil frames={FOCUS_ICON.parts.hand} />
    </g>
  </SketchSvg>
);

// FINANCE — a coin over a small stack; the coin floats down and back, slowly.
export const FinanceVector: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <SketchSvg size={size}>
    <Boil frames={FINANCE_ICON.frames} />
    <g className="sketch-float">
      <Boil frames={FINANCE_ICON.parts.coin} />
    </g>
  </SketchSvg>
);

// TASKS — a clipboard with its ticked lines.
export const TasksVector: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <SketchSvg size={size}>
    <Boil frames={TASKS_ICON.frames} />
  </SketchSvg>
);

// CHEER — an apple for good news (an apple a day).
export const CheerVector: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <SketchSvg size={size}>
    <Boil frames={CHEER_ICON.frames} />
  </SketchSvg>
);

// TIME — a clock showing the real time, re-read every half minute.
export const TimeVector: React.FC<{ size?: number }> = ({ size = 20 }) => {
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
      <g transform={`rotate(${hourDeg} 500 500)`}><Boil frames={TIME_ICON.parts.hour} /></g>
      <g transform={`rotate(${minuteDeg} 500 500)`}><Boil frames={TIME_ICON.parts.minute} /></g>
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
