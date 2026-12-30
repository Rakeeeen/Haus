/**
 * Reads a trackpad's sideways wheel steps as separate swipes. The browser gives no "fingers lifted" event, and a Mac keeps
 * sending momentum for a second or more afterwards, so waiting for silence made a quick next swipe part of the last one
 * (the third swipe in a row did nothing). Here a swipe is over as soon as its steps start dying away, and what follows is
 * ignored until the steps grow again — a new push — or stop.
 */
import { isCoasting, velocityOf } from '@/ui/swipeDecision';

/** A silence this long ends a swipe, and its momentum. */
export const WHEEL_IDLE_MS = 90;
/** During momentum, a step this much above the smallest one seen since (and at least this big) is the fingers again. */
const PUSH_RATIO = 1.8;
const PUSH_PX = 6;

export interface WheelStep {
  /** This step starts a new swipe. */
  started: boolean;
  /** How far to move for this step (0 for momentum, which is not followed). */
  move: number;
  /** The fingers have lifted: decide now. `velocity` is px per ms, in the steps' own direction. */
  released: { velocity: number } | null;
}

// audit-disable-line fn-size — one swipe on the trackpad: its steps share the gesture
export function createWheelSwipes() {
  let phase: 'idle' | 'moving' | 'coasting' = 'idle';
  let last = 0;
  let low = Infinity;
  let sign = 1;
  let deltas: number[] = [];
  let peak = 0;
  let samples: Array<[number, number]> = [];

  const begin = (delta: number) => { phase = 'moving'; sign = Math.sign(delta) || 1; deltas = []; peak = 0; samples = []; };

  return {
    /** The swipe is over because nothing more arrived. Returns its release, if it had not been released yet. */
    stop(): WheelStep['released'] {
      const was = phase;
      phase = 'idle';
      return was === 'moving' ? { velocity: velocityOf(samples, samples.length ? samples[samples.length - 1][0] : 0) } : null;
    },
    step(delta: number, at: number): WheelStep {
      const size = Math.abs(delta);
      if (phase !== 'idle' && at - last > WHEEL_IDLE_MS) phase = 'idle';
      last = at;
      if (phase === 'coasting') {
        const turned = Math.sign(delta) !== sign && size >= PUSH_PX;
        const pushed = size >= PUSH_PX && size > low * PUSH_RATIO;
        low = Math.min(low, size);
        if (!turned && !pushed) return { started: false, move: 0, released: null };
        phase = 'idle';
      }
      const started = phase === 'idle';
      if (started) begin(delta);
      const along = delta * sign;
      deltas.push(Math.max(0, along));
      if (deltas.length > 6) deltas.shift();
      peak = Math.max(peak, along);
      samples.push([at, delta]);
      if (samples.length > 12) samples.shift();
      if (isCoasting(deltas, peak)) {
        phase = 'coasting';
        low = size;
        return { started, move: delta, released: { velocity: velocityOf(samples, at) } };
      }
      return { started, move: delta, released: null };
    },
  };
}
