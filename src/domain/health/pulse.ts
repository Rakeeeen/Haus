import { beatSeconds } from '@/domain/health/body';
import type { Watch } from '@/domain/health/watch';

/**
 * The shape of one beat, as a function of how far through it we are (0 to 1; any number is carried round). The heart, the
 * blood in its vessels and the trace under it are all drawn from the same figure, so they stay together.
 */

const wrap = (phase: number): number => ((phase % 1) + 1) % 1;

/** A beat's points, `[how far through, value]`, in order, from 0 to 1. */
type Curve = readonly (readonly [number, number])[];

/** The heart swells twice, lub-dub, then rests. */
const SWELL: Curve = [[0, 1], [0.08, 1.05], [0.17, 1.005], [0.25, 1.03], [0.36, 1], [1, 1]];
/** A drop of blood lights quickly and fades. */
const GLOW: Curve = [[0, 0.15], [0.12, 1], [0.4, 0.15], [1, 0.15]];

function along(curve: Curve, phase: number, ease: (t: number) => number): number {
  const at = wrap(phase);
  const next = curve.findIndex(([x], i) => i > 0 && at <= x);
  const [x0, y0] = curve[next - 1];
  const [x1, y1] = curve[next];
  return y0 + (y1 - y0) * ease((at - x0) / (x1 - x0));
}

/** How big the heart is drawn, at this point of the beat. */
export const beatScale = (phase: number): number => along(SWELL, phase, (t) => 1 - (1 - t) ** 2);

/** How bright a drop is, at this point of the beat. */
export const dropGlow = (phase: number): number => along(GLOW, phase, (t) => t);

/** How long a reading stands for his rhythm now. */
const FRESH_MS = 30 * 60_000;

/** `rates`: what the heart beats at now. `trace`: what runs under it, a beat to each. `expected`: not read, but usual. */
export interface Rhythm { rates: number[]; trace: number[]; expected: boolean }

/**
 * His last readings while they are fresh; after that what is usual for him at this hour, or, with nothing to go by yet, the
 * last rate there was.
 */
export function rhythmOf(watch: Watch | null, now: Date = new Date()): Rhythm | null {
  const heart = watch?.heart;
  if (heart && now.getTime() - Date.parse(heart.at) <= FRESH_MS) {
    const rates = heart.recent?.length ? heart.recent : [heart.bpm];
    return { rates, trace: heart.trend?.length ? heart.trend : rates, expected: false };
  }
  const usual = watch?.usual?.[String(now.getHours())] ?? heart?.bpm;
  return usual ? { rates: [usual], trace: [usual], expected: true } : null;
}

/** Where each rate stands among them, 0 (the slowest) to 1; a spread under 10 is not blown up to the whole height. */
export function heightsOf(rates: readonly number[]): number[] {
  const low = Math.min(...rates);
  const high = Math.max(...rates);
  const spread = Math.max(10, high - low);
  const floor = (low + high - spread) / 2;
  return rates.map((rate) => (rate - floor) / spread);
}

/** A run of beats to be repeated: how long each lasts, when it starts in the run, and how long the run is. */
export interface Run { periods: number[]; starts: number[]; total: number }

export function runOf(rates: readonly number[]): Run {
  const periods = rates.map(beatSeconds);
  const starts: number[] = [];
  const total = periods.reduce((at, period) => (starts.push(at), at + period), 0);
  return { periods, starts, total };
}

/** How far through its beat the run is at `seconds`, 0 to 1. */
export function phaseIn({ periods, starts, total }: Run, seconds: number): number {
  const at = wrap(seconds / total) * total;
  let beat = starts.length - 1;
  while (beat > 0 && starts[beat] > at) beat -= 1;
  return (at - starts[beat]) / periods[beat];
}
