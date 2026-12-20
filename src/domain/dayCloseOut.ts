import { closeOutFocusDay, weekOrSeed, type FocusDayStats, type FocusWeekDay } from '@/domain/focus/session';

/**
 * Closing a day, worked out from what is saved on the server (not from a device's copy). A day is closed once, and only forward:
 * a device that thinks an older day is due (its prayer times are old, its clock is off) must not close anything again.
 */
export function isDayClosed(lastClosed: string, dayKey: string): boolean {
  return !!lastClosed && Date.parse(lastClosed) >= Date.parse(dayKey);
}

export interface WaterClose { glasses?: number; history?: Record<string, number>; closed: string }

/** What closing `dayKey` writes, or null when there is nothing to do. `onlyNote` records the day and touches no count. */
export function closeWaterDay(
  saved: { closed: string; glasses: number; history: Record<string, number> }, dayKey: string, onlyNote = false,
): WaterClose | null {
  if (isDayClosed(saved.closed, dayKey)) return null;
  if (onlyNote) return { closed: dayKey };
  const { glasses, history } = saved;
  return {
    closed: dayKey,
    glasses: 0,
    ...(glasses > 0 ? { history: { ...history, [dayKey]: Math.max(glasses, history[dayKey] ?? 0) } } : {}),
  };
}

export interface FocusClose { sessions?: number; week?: FocusWeekDay[]; history?: Record<string, FocusDayStats>; closed: string }

export function closeFocusDay(
  saved: { closed: string; week: FocusWeekDay[] | null; history: Record<string, FocusDayStats> },
  day: { key: string; dayIndex: number }, seed: FocusWeekDay[], onlyNote = false,
): FocusClose | null {
  if (isDayClosed(saved.closed, day.key)) return null;
  if (onlyNote) return { closed: day.key };
  const { archived, nextWeek } = closeOutFocusDay(weekOrSeed(saved.week, seed), day.dayIndex, seed);
  return {
    closed: day.key,
    sessions: 0,
    week: nextWeek,
    ...(archived ? { history: { ...saved.history, [day.key]: archived } } : {}),
  };
}

/**
 * Closing the focus night at Fajr. What was done after Isha sits on the slot of the day that closed (and in the session count):
 * it is added to that day's history and the slot is zeroed, so a new day starts clean. Today's own sessions stay in the count.
 */
export function closeFocusNight(
  saved: { closed: string; sessions: number; week: FocusWeekDay[] | null; history: Record<string, FocusDayStats> },
  day: { key: string; dayIndex: number }, seed: FocusWeekDay[],
): FocusClose | null {
  if (isDayClosed(saved.closed, day.key)) return null;
  const week = weekOrSeed(saved.week, seed);
  const slot = week[day.dayIndex];
  if (!slot || !(slot.sessions > 0)) return { closed: day.key }; // no night focus: only note the day
  const before = saved.history[day.key];
  return {
    closed: day.key,
    sessions: Math.max(0, saved.sessions - slot.sessions),
    week: week.map((d, i) => (i === day.dayIndex ? { sessions: 0, minutes: 0 } : d)),
    history: { ...saved.history, [day.key]: { sessions: (before?.sessions || 0) + slot.sessions, minutes: (before?.minutes || 0) + (slot.minutes || 0) } },
  };
}
