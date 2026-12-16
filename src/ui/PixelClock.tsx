import React from 'react';
import { ICON_STROKE_LINECAP } from '@/ui/icons';
import { CLOCK_FACE, ClockHandLayer } from '@/ui/pixelClockFace';
import { dialAngle } from '@/ui/dialAngle';

/**
 * A pixel-art clock: a square-pixel face in a neutral tone, with one ordinary
 * smooth hand: aluminum for focus, the session's color on a break or in
 * overtime. One turn for the whole session (`sessionSeconds`: 25 minutes, or
 * whatever it is); in overtime one turn a minute, counting the seconds
 * (ui/dialAngle.ts).
 *
 * The hand is driven by its own animation frame loop at a steady pace, not
 * by the counter's integer-second ticks — those arrive a little early or late,
 * and a hand chasing them stalls and catches up. Instead it free-runs and is
 * only re-anchored to the counter if it ever drifts more than about a second
 * away (a new session, a reset, a tab that was backgrounded). Frozen while
 * paused. The angle is unwrapped so crossing 12 never spins it backwards.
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
  const counterRef = React.useRef(Math.max(0, Math.floor(elapsedSeconds)));
  counterRef.current = Math.max(0, Math.floor(elapsedSeconds));
  const handRef = React.useRef<HTMLDivElement>(null);
  // Seconds of elapsed time the hand is currently showing, and when that was set.
  const anchor = React.useRef({ seconds: counterRef.current, at: performance.now() });

  React.useEffect(() => {
    let frame = 0;
    const draw = (seconds: number) => {
      handRef.current?.style.setProperty('transform', `rotate(${dialAngle(seconds, sessionSeconds)}deg)`);
    };
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const counter = counterRef.current;
      let shown = anchor.current.seconds + (performance.now() - anchor.current.at) / 1000;
      // The counter floors and its 200ms interval runs a little late, so a
      // healthy hand sits in [counter, counter + ~1.3). Only a real discontinuity
      // (new session, reset, throttled background tab) is far outside that —
      // a tighter bound mistakes ordinary tick jitter for drift and yanks the
      // hand backwards, which reads as it stalling.
      if (shown < counter - 1.5 || shown > counter + 2.5) {
        shown = counter + 0.5;
        anchor.current = { seconds: shown, at: performance.now() };
      }
      draw(shown);
    };
    if (running) {
      anchor.current = { seconds: Math.max(anchor.current.seconds, counterRef.current), at: performance.now() };
      frame = requestAnimationFrame(tick);
    } else {
      anchor.current = { seconds: counterRef.current, at: performance.now() };
      draw(counterRef.current);
    }
    return () => cancelAnimationFrame(frame);
  }, [running, sessionSeconds, running ? -1 : Math.floor(elapsedSeconds)]);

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
