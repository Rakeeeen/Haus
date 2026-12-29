import { DEFAULT_WATER_GOAL } from '@/domain/water';
import { byLang } from '@/lib/i18n';
/**
 * A month's fingerprint: two closed lines round a centre, one for water and one for focus, a point per day, further out the more
 * there was that day. Kept apart (not added into one score) and drawn as outlines, so months have different silhouettes.
 */
export interface FingerprintDay { water: number; focus: number }

/** Where a day with nothing sits, as a share of the radius: not at the centre, so the line stays a ring. */
const EMPTY = 0.16;

/** A day's distance from the centre as a share of the radius. The curve (power 1.5) widens the gap between a half day and a full one. */
export const reach = (amount: number, full: number): number =>
  full > 0 ? EMPTY + (1 - EMPTY) * Math.min(1, Math.max(0, amount) / full) ** 1.5 : EMPTY;

/** The longest focus of any day given: what a full focus reach means that year. */
export const fullFocus = (days: Iterable<FingerprintDay>): number => Math.max(0, ...Array.from(days, (d) => d.focus));

/** A smooth closed path through one point per day, clockwise from twelve o'clock. */
function ringPath(shares: number[], centre: number, radius: number): string {
  const points = shares.map((share, i) => {
    const angle = (i / shares.length) * Math.PI * 2 - Math.PI / 2;
    return [centre + Math.cos(angle) * radius * share, centre + Math.sin(angle) * radius * share] as const;
  });
  const at = (i: number) => points[(i + points.length) % points.length];
  const mid = (i: number) => [(at(i)[0] + at(i + 1)[0]) / 2, (at(i)[1] + at(i + 1)[1]) / 2];
  const n = (v: number) => v.toFixed(2);
  const curves = points.map((_, i) => `Q${n(at(i)[0])} ${n(at(i)[1])} ${n(mid(i)[0])} ${n(mid(i)[1])}`);
  return `M${n(mid(-1)[0])} ${n(mid(-1)[1])}${curves.join('')}Z`;
}

/** The two lines of the month `monthKey` ("2026-11") from the days recorded in it. */
export function monthRings(
  monthKey: string, days: Record<string, FingerprintDay>, focusFull: number, centre: number, radius: number, waterGoal = DEFAULT_WATER_GOAL,
): { water: string; focus: string } {
  const [year, month] = monthKey.split('-').map(Number);
  const dates = Array.from({ length: new Date(year, month, 0).getDate() }, (_, i) => `${monthKey}-${String(i + 1).padStart(2, '0')}`);
  return {
    water: ringPath(dates.map((d) => reach(days[d]?.water ?? 0, waterGoal)), centre, radius),
    focus: ringPath(dates.map((d) => reach(days[d]?.focus ?? 0, focusFull)), centre, radius),
  };
}

/** What a month's two shapes stand for, with its figures: the tooltip over a fingerprint. */
export function monthTip(days: Record<string, FingerprintDay>): string {
  const all = Object.values(days);
  const average = (pick: (d: FingerprintDay) => number) => all.reduce((sum, d) => sum + (pick(d) || 0), 0) / (all.length || 1);
  const water = Math.round(average((d) => d.water)), focus = Math.round(average((d) => d.focus));
  return byLang(`Grey: water, ${water} glasses a day · Purple: focus, ${focus} min a day`, `الرمادي: المية، ${water} كوباية في اليوم · البنفسجي: التركيز، ${focus} دقيقة في اليوم`);
}
