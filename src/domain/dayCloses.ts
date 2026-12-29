import { POMODORO_WEEKLY_MOCK } from '@/constants/mockData';
import { closeFocusDay, closeFocusNight, closeWaterDay } from '@/domain/dayCloseOut';
import { closedWaterDayKey, focusCloseOut, focusNightCloseOut, waterMarkerKey, type DayRole } from '@/domain/dayRules';
import type { PrayerTimes } from '@/domain/devotion/prayer';
import type { FocusDayStats, FocusWeekDay } from '@/domain/focus/week';

/**
 * The closes that are due at `now`, each as one step to run on what the server holds. The Worker runs them on the minute
 * (worker/src/dayClose.js) and any open device does too (app/DailyResetManager): the same steps, so it happens once.
 */
export interface DayClose {
  /** The value noting it ran, and the day it closes (a `toDateString()`): when the two already match there is nothing to do. */
  marker: string;
  day: string;
  /** The values it reads and writes, the marker first. */
  keys: string[];
  /** What to write given what is saved, or null for nothing. */
  compute: (saved: Record<string, unknown>) => Record<string, unknown> | null;
}

/** Only the parts a close changed, under their keys. */
const written = (marker: string, closed: string, parts: Record<string, unknown>) =>
  ({ [marker]: closed, ...Object.fromEntries(Object.entries(parts).filter(([, value]) => value !== undefined)) });

const history = (saved: Record<string, unknown>) => (saved.pomodoro_history as Record<string, FocusDayStats>) || {};
const week = (saved: Record<string, unknown>) => (saved.pomodoro_week as FocusWeekDay[]) ?? null;

/** `saved.marker` has never been written: a guest's first time, when only the day is noted (zeroing could erase today). */
const firstTime = (role: DayRole, closed: unknown) => role === 'guest' && !closed;

function waterClose(role: DayRole, times: PrayerTimes | undefined, now: Date): DayClose {
  const marker = waterMarkerKey(role);
  const day = closedWaterDayKey(role, times, now);
  return {
    marker, day,
    keys: [marker, 'hydration_glasses', 'hydration_history'],
    compute: (saved) => {
      const closed = (saved[marker] as string) || '';
      const next = closeWaterDay({
        closed, glasses: Number(saved.hydration_glasses) || 0, history: (saved.hydration_history as Record<string, number>) || {},
      }, day, firstTime(role, closed));
      return next && written(marker, next.closed, { hydration_glasses: next.glasses, hydration_history: next.history });
    },
  };
}

function focusClose(role: DayRole, times: PrayerTimes | undefined, now: Date): DayClose | null {
  const close = focusCloseOut(role, times, now);
  if (!close.due) return null;
  const marker = role === 'guest' ? 'system_guest_focus_closed' : 'system_last_pomo_reset_date';
  return {
    marker, day: close.key,
    keys: [marker, 'pomodoro_week', 'pomodoro_history', 'pomodoro_sessions'],
    compute: (saved) => {
      const closed = (saved[marker] as string) || '';
      const next = closeFocusDay({ closed, week: week(saved), history: history(saved) }, close, POMODORO_WEEKLY_MOCK, firstTime(role, closed));
      return next && written(marker, next.closed, { pomodoro_sessions: next.sessions, pomodoro_week: next.week, pomodoro_history: next.history });
    },
  };
}

/** What was focused in the night sits on the closed day's slot until Fajr moves it to that day's history. */
function nightClose(role: DayRole, times: PrayerTimes | undefined, now: Date): DayClose | null {
  const close = focusNightCloseOut(times, now);
  if (!close.due) return null;
  const marker = role === 'guest' ? 'system_guest_focus_night_closed' : 'system_focus_night_closed';
  return {
    marker, day: close.key,
    keys: [marker, 'pomodoro_week', 'pomodoro_history', 'pomodoro_sessions'],
    compute: (saved) => {
      const next = closeFocusNight({
        closed: (saved[marker] as string) || '', sessions: Number(saved.pomodoro_sessions) || 0, week: week(saved), history: history(saved),
      }, close, POMODORO_WEEKLY_MOCK);
      return next && written(marker, next.closed, { pomodoro_sessions: next.sessions, pomodoro_week: next.week, pomodoro_history: next.history });
    },
  };
}

export const closesDue = (role: DayRole, times: PrayerTimes | undefined, now: Date = new Date()): DayClose[] =>
  [waterClose(role, times, now), focusClose(role, times, now), nightClose(role, times, now)].filter((c): c is DayClose => c !== null);
