import { shiftDay } from '@/domain/health/log';
import type { Weight } from '@/domain/health/watch';

/**
 * What he really burns a day, worked out from what he ate and what the scale did between his weighings, which is truer than
 * a wrist's guess or a formula: what went in, less what stayed on him (a kilo of body is about 7700 calories). A weighing a
 * month is enough; more of them make it steadier, as a single one moves a kilo with water alone.
 */
/** How far back a weighing still counts. */
const WINDOW = 58;
const DAYS_NEEDED = 10;
/** Days between the first weighing and the last before their slope says anything. */
const SPAN_NEEDED = 21;
/** The newest weighing is no older than this, or the figure is about a time gone by. */
const STALE = 40;
const KCAL_PER_KG = 7700;
/** A target this far under the burn takes off about half a kilo a week; never under the floor. */
const DEFICIT = 500;
const FLOOR = 1500;

export type RealBurn =
  | { ready: false; moreDays: number; weighAgain: boolean }
  | { ready: true; burn: number; perWeek: number; days: number; budget: number };

const dayNumber = (day: string): number => Date.parse(`${day}T00:00:00Z`) / 86_400_000;
const toTen = (value: number): number => Math.round(value / 10) * 10;

/** The line through the weighings, in kilos a day. */
function slope(weights: readonly Weight[]): number {
  const xs = weights.map((w) => dayNumber(w.date));
  const meanX = xs.reduce((a, b) => a + b, 0) / xs.length;
  const meanY = weights.reduce((a, w) => a + w.kg, 0) / weights.length;
  return xs.reduce((sum, x, i) => sum + (x - meanX) * (weights[i].kg - meanY), 0) / xs.reduce((sum, x) => sum + (x - meanX) ** 2, 0);
}

/** `eaten` answers the calories of a day he closed, and nothing for any other. */
export function realBurn(eaten: (day: string) => number | undefined, weights: readonly Weight[], today: string): RealBurn {
  const from = shiftDay(today, -WINDOW);
  const weighed = weights.filter((w) => w.date >= from && w.date <= today);
  const first = weighed[0]?.date ?? today;
  const last = weighed[weighed.length - 1]?.date ?? today;
  const weighAgain = dayNumber(last) - dayNumber(first) < SPAN_NEEDED || dayNumber(today) - dayNumber(last) > STALE;
  // The days the weighings stand on either side of; until there are two far enough apart, the days he has closed lately.
  const start = weighAgain ? from : first;
  const length = dayNumber(weighAgain ? today : last) - dayNumber(start);
  const intakes = Array.from({ length }, (_, i) => eaten(shiftDay(start, i))).filter((kcal): kcal is number => !!kcal);
  const moreDays = Math.max(0, DAYS_NEEDED - intakes.length);
  if (moreDays || weighAgain) return { ready: false, moreDays, weighAgain };
  const perDay = slope(weighed);
  const burn = toTen(intakes.reduce((a, b) => a + b, 0) / intakes.length - perDay * KCAL_PER_KG);
  return { ready: true, burn, perWeek: Math.round(perDay * 7 * 10) / 10, days: intakes.length, budget: Math.max(FLOOR, toTen(burn - DEFICIT)) };
}
