/**
 * Where the water day stands: whether a glass can be added, and which day it counts for. Ordinarily water closes in the
 * evening and opens at Fajr (`domain/dayRules`). A fast turns it around: shut from Fajr to Maghrib, open through the night,
 * with every glass of the night on the day that was fasted. What is saved keeps the same shape either way.
 */
import { closedWaterDayKey, isWaterClosedFor, type DayRole } from '@/domain/dayRules';
import { getDayMoments, type PrayerTimes } from '@/domain/devotion/prayer';
import { fastsOn, type Fasting } from '@/domain/fasting';
import type { WaterTally } from '@/domain/water';
import { tr } from '@/lib/i18n';

export interface WaterPhase {
  /** The ordinary «Add Glass» works now. */
  open: boolean;
  /** The day the glasses on screen belong to (`toDateString()`). */
  dayKey: string;
  /** Part of that day's count is (or is about to be) in the history: it has closed, or this is the night of a fast. */
  late: boolean;
  /** Shut because of a fast: it opens at Maghrib. */
  fasting: boolean;
}

export function waterPhase(role: DayRole, times: PrayerTimes | undefined, fasting: Fasting, now: Date = new Date()): WaterPhase {
  const { fajr, maghrib } = getDayMoments(times, now);
  const t = now.getTime();
  const dayFrom = (offset: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  const today = dayFrom(0);
  if (t >= fajr && t < maghrib && fastsOn(fasting, today)) return { open: false, dayKey: today.toDateString(), late: false, fasting: true };
  // A night is open when the day behind it was fasted (breaking the fast) or the one ahead is (the meal before it).
  const before = t < fajr ? -1 : 0;
  const night = t < fajr || t >= maghrib;
  if (night && (fastsOn(fasting, dayFrom(before)) || fastsOn(fasting, dayFrom(before + 1)))) {
    return { open: true, dayKey: dayFrom(before).toDateString(), late: true, fasting: false };
  }
  const closed = isWaterClosedFor(role, times, now);
  return { open: !closed, dayKey: closed ? closedWaterDayKey(role, times, now) : today.toDateString(), late: closed, fasting: false };
}

/** The glasses of the day on screen. */
export const dayTally = ({ glasses, history }: WaterTally, { late, dayKey }: WaterPhase): number =>
  late ? glasses + (history[dayKey] || 0) : glasses;

/** What a shut water day says. */
export const waterClosedText = ({ fasting }: WaterPhase): string =>
  fasting ? tr('Fasting. Water opens at Maghrib') : tr('Water closed until Fajr');
