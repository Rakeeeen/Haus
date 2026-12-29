import { getDayMoments, type PrayerTimes } from '@/domain/devotion/prayer';

/**
 * The day the body's figures and the daily record are on (SPEC 2.2): it turns at Fajr, as the food day does. A night is
 * still counted on the morning it ended (domain/health/body), which comes on screen once that day's Fajr has passed.
 */
export function fajrDay(times: PrayerTimes | undefined, now: Date = new Date()): Date {
  return now.getTime() < getDayMoments(times, now).fajr ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12) : new Date(now);
}
