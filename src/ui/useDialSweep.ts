import { useEffect, useRef, type RefObject } from 'react';
import { useLight } from '@/lib/performanceMode';
import { dialAngle } from '@/ui/dialAngle';
import { handEasing } from '@/ui/handEasing';

/** How often the hand is checked against the session's counter. */
const CHECK_MS = 250;

/**
 * Turns the focus dial's hand (ui/dialAngle). While the session runs, the turn is handed to the browser's compositor, so the
 * hand moves on every frame the screen shows and the page does no work for it. It free-runs rather than chasing the counter's
 * whole seconds (they arrive a little early or late, and a hand chasing them stalls and catches up), and is set again only
 * when it has really drifted: a new session, a reset, a tab that was asleep. Still while paused.
 */
export function useDialSweep(hand: RefObject<HTMLElement | null>, elapsedSeconds: number, sessionSeconds: number, running: boolean): void {
  const light = useLight();
  const counter = useRef(0);
  counter.current = Math.max(0, Math.floor(elapsedSeconds));
  // Seconds of elapsed time the hand was showing, and when.
  const anchor = useRef({ seconds: counter.current, at: performance.now() });
  const pausedAt = running ? -1 : Math.floor(elapsedSeconds);

  useEffect(() => {
    const el = hand.current;
    if (!el) return undefined;
    const draw = (degrees: number) => el.style.setProperty('transform', `rotate(${degrees}deg)`);
    if (!running) {
      anchor.current = { seconds: counter.current, at: performance.now() };
      draw(dialAngle(counter.current, sessionSeconds));
      return undefined;
    }
    anchor.current = { seconds: Math.max(anchor.current.seconds, counter.current), at: performance.now() };
    let sweep: Animation | undefined;
    let wasPast: boolean | undefined;
    const check = () => {
      let shown = anchor.current.seconds + (performance.now() - anchor.current.at) / 1000;
      // The counter floors and runs a little late, so a healthy hand sits in [counter, counter + ~1.3).
      const jumped = shown < counter.current - 1.5 || shown > counter.current + 2.5;
      if (jumped) { shown = counter.current + 0.5; anchor.current = { seconds: shown, at: performance.now() }; }
      const past = sessionSeconds > 0 && shown > sessionSeconds;
      if (sweep && !jumped && past === wasPast) return;
      wasPast = past;
      sweep?.cancel();
      const from = dialAngle(shown, sessionSeconds);
      draw(from);
      const turnSeconds = sessionSeconds > 0 && !past ? sessionSeconds : 60;
      sweep = el.animate?.([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${from + 360}deg)` }], { duration: turnSeconds * 1000, iterations: Infinity, easing: handEasing(turnSeconds * 1000, light) });
    };
    check();
    const timer = setInterval(check, CHECK_MS);
    return () => { clearInterval(timer); sweep?.cancel(); };
  }, [hand, running, sessionSeconds, pausedAt, light]);
}
