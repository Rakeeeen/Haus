import type { Random } from '@/ui/rain/rainPhysics';

/**
 * The wind: nearly none, so the rain falls straight, until a gust comes. Nothing about the next one can be guessed from the
 * last: the wait is drawn with no memory (a Poisson process), and so are its side, its strength, how long it lasts, how
 * fast it builds, how it flutters and how fast it crosses the screen. It crosses, so one side bends before the other.
 */
export interface Gust {
  /** Seconds since it set off, how long it blows at any one place, and the share of that spent building up. */
  age: number; length: number; rise: number;
  /** m/s at its height, and which way it blows. */
  strength: number; way: 1 | -1;
  /** How much it wavers (a share of its strength) and how fast (rad/s). */
  flutter: number; beat: number;
  /** How fast its front crosses the screen (px/s). */
  front: number;
}

export interface Wind { gust: Gust | null; way: 1 | -1; /** Seconds of calm left; null until one is drawn. */ calm: number | null; waited: number }

/** What there always is of a breath (m/s): hardly a lean. */
const CALM = 0.12;
/** Gusts this close together are one blow of weather: they come from the same side, so the rain never swings to and fro. */
const SAME_BLOW = 20;

export const stillWind = (): Wind => ({ gust: null, way: 1, calm: null, waited: 0 });

function newGust(way: 1 | -1, random: Random): Gust {
  return {
    age: 0, way, length: 3 + random() * 17, rise: 0.15 + random() * 0.4,
    // Mostly gentle, now and then a strong one.
    strength: 0.6 + 4 * random() ** 2,
    flutter: random() * 0.35, beat: 1 + random() * 4, front: 600 + random() * 1200,
  };
}

/** The wind `seconds` later on a screen `width` wide, where gusts are `every` seconds apart on average. */
export function advanceWind(wind: Wind, seconds: number, { width, every }: { width: number; every: number }, random: Random): void {
  const { gust } = wind;
  if (gust) {
    gust.age += seconds;
    if (gust.age > gust.length + width / gust.front) wind.gust = null;
    return;
  }
  wind.calm ??= -Math.log(1 - random()) * every;
  wind.waited += seconds;
  if (wind.waited < wind.calm) return;
  if (wind.waited >= SAME_BLOW) wind.way = random() < 0.5 ? 1 : -1;
  wind.gust = newGust(wind.way, random);
  wind.calm = null;
  wind.waited = 0;
}

/** 0 to 1 and back over a gust's life, easing at both ends. */
function swell(through: number, rise: number): number {
  if (through <= 0 || through >= 1) return 0;
  const way = through < rise ? through / rise : (1 - through) / (1 - rise);
  return way * way * (3 - 2 * way);
}

/** The wind across the screen (m/s, positive to the right) at `x` of a screen `width` wide. */
export function windAt({ gust, way }: Wind, x: number, width: number): number {
  if (!gust) return way * CALM;
  const here = gust.age - (gust.way > 0 ? x : width - x) / gust.front;
  const waver = 1 + gust.flutter * Math.sin(here * gust.beat);
  return gust.way * (CALM + gust.strength * swell(here / gust.length, gust.rise) * waver);
}
