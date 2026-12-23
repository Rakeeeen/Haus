import React from 'react';
import { ICON_STROKE_LINECAP } from '@/ui/icons';
import { CLOCK_FACE, ClockHandLayer } from '@/ui/pixelClockFace';
import { useDialSweep } from '@/ui/useDialSweep';

/**
 * A pixel-art clock: a square-pixel face in a neutral tone, with one ordinary
 * smooth hand: aluminum for focus, the session's color on a break or in
 * overtime. One turn for the whole session (`sessionSeconds`: 25 minutes, or
 * whatever it is); in overtime one turn a minute, counting the seconds
 * (ui/dialAngle.ts).
 *
 * The hand sweeps smoothly on its own while the session runs (`useDialSweep`).
 */
export const PixelClock: React.FC<{
  elapsedSeconds: number;
  /** The session's length; without it the hand counts seconds. */
  sessionSeconds?: number;
  mode: 'focus' | 'break';
  isOvertime: boolean;
  running: boolean;
  width?: string;
}> = ({ elapsedSeconds, sessionSeconds = 0, mode, isOvertime, running, width = '120px' }) => {
  const handColor = isOvertime ? 'var(--pomo-overtime)' : mode === 'break' ? 'var(--pomo-break)' : 'var(--sepia-mark)';
  const handRef = React.useRef<HTMLDivElement>(null);
  useDialSweep(handRef, elapsedSeconds, sessionSeconds, running);

  const { size, center, cells } = CLOCK_FACE;

  return (
    <div className="relative" style={{ width }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="block w-full h-auto">{cells}</svg>
      <ClockHandLayer ref={handRef}>
        <line x1={center} y1={center + 12} x2={center} y2={center - 58} stroke={handColor} strokeWidth={5} strokeLinecap={ICON_STROKE_LINECAP} />
        <circle cx={center} cy={center} r={7} fill={handColor} />
      </ClockHandLayer>
    </div>
  );
};
