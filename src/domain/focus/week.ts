/**
 * The focus week as it is stored, and closing a day of it. Nothing else is imported here: the Worker closes days with
 * it too (worker/src/dayClose.js), and must not pull the app's screens in with it.
 */

/** One day of Focus: how many sessions were finished and how many minutes they added up to. */
export interface FocusDayStats {
  sessions: number;
  minutes: number;
}

/** A day in the Focus week array. The seed data only has `sessions`; `minutes` appears once something is logged. */
export interface FocusWeekDay {
  day?: string;
  sessions: number;
  minutes?: number;
}

/** The week as stored, or `seed` when what is stored isn't a full week (a missing or half-written value). */
export function weekOrSeed(stored: unknown, seed: FocusWeekDay[]): FocusWeekDay[] {
  return Array.isArray(stored) && stored.length === 7 ? (stored as FocusWeekDay[]) : seed;
}

/** Friday (Mon = 0 … Sun = 6) — the last day of the Focus week: its Isha close-out starts the next week. */
const LAST_WEEKDAY_INDEX = 4;

/**
 * Closing out a focus day at Isha: what goes into the history (nothing, if no session was done) and what the week shows
 * after it — today's slot zeroed, or, after Friday's Isha, the whole week started fresh from `seed`.
 */
export function closeOutFocusDay(
  week: FocusWeekDay[],
  dayIndex: number,
  seed: FocusWeekDay[],
): { archived: FocusDayStats | null; nextWeek: FocusWeekDay[] } {
  const today = week[dayIndex] || { sessions: 0, minutes: 0 };
  return {
    archived: today.sessions > 0 ? { sessions: today.sessions, minutes: today.minutes || 0 } : null,
    nextWeek: dayIndex === LAST_WEEKDAY_INDEX ? seed : week.map((day, i) => (i === dayIndex ? { sessions: 0, minutes: 0 } : day)),
  };
}
