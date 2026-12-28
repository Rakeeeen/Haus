/**
 * The food day turns at Fajr, always: what is eaten from one Fajr to the next is one day's, fasted or not. A fast only
 * changes what the day is called: its meals, its hours (Maghrib to Fajr, where an ordinary day's are 10 to 6) and its water.
 */
import { getDayMoments, type PrayerTimes } from '@/domain/devotion/prayer';
import { fastsOn, type Fasting } from '@/domain/fasting';
import { dateKey, shiftDay } from '@/domain/health/log';
import type { Meal } from '@/domain/health/types';

const OPENS_AT_HOUR = 10;
const CLOSES_AT_HOUR = 18;
/** For this long after Maghrib, what is eaten is the breaking of the fast. */
const IFTAR_MS = 3 * 3_600_000;

export interface FoodDay {
  /** The day eating is written on now (`YYYY-MM-DD`). */
  key: string;
  /** That day is a fasted one. */
  fasting: boolean;
  /** It is still before Fajr: the day is the one that started yesterday. */
  beforeFajr: boolean;
}

/** A day key as a moment of that day. */
const noonOf = (day: string): Date => new Date(`${day}T12:00:00`);
export const fastedOn = (fasting: Fasting, day: string): boolean => fastsOn(fasting, noonOf(day));

export function foodDay(times: PrayerTimes | undefined, fasting: Fasting, now: Date = new Date()): FoodDay {
  const { fajr } = getDayMoments(times, now);
  const beforeFajr = now.getTime() < fajr;
  const calendar = dateKey(now);
  const key = beforeFajr ? shiftDay(calendar, -1) : calendar;
  const fasted = fastedOn(fasting, key);
  return { key, fasting: fasted, beforeFajr };
}

const byHour = (hour: number): Meal => {
  if (hour >= 4 && hour < OPENS_AT_HOUR + 3) return 'breakfast';
  if (hour >= OPENS_AT_HOUR + 3 && hour < 16) return 'lunch';
  if (hour >= 16 && hour < CLOSES_AT_HOUR + 1) return 'snacks';
  return 'dinner';
};

/** The meal the hour is most likely at: what adding food starts on. */
export function mealAt(times: PrayerTimes | undefined, fasting: Fasting, now: Date = new Date()): Meal {
  const { maghrib } = getDayMoments(times, now);
  const day = foodDay(times, fasting, now);
  // Before Fajr the day is still yesterday's: its suhoor if the Fajr coming starts a fast, else a late dinner.
  if (day.beforeFajr) return fastsOn(fasting, now) ? 'suhoor' : 'dinner';
  if (!day.fasting) return byHour(now.getHours());
  // Until Maghrib and for a while after it, what is written is the breaking of the fast.
  return now.getTime() - maghrib < IFTAR_MS ? 'breakfast' : 'dinner';
}
