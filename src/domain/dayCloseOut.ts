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

function addDay(history: Record<string, FocusDayStats>, key: string, day: FocusDayStats): Record<string, FocusDayStats> {
  const before = history[key];
  return { ...history, [key]: before ? { ...before, sessions: before.sessions + day.sessions, minutes: before.minutes + day.minutes } : day };
}

export interface FocusClose { sessions?: number; week?: FocusWeekDay[]; history?: Record<string, FocusDayStats>; closed: string }

export function closeFocusDay(
  saved: { closed: string; week: FocusWeekDay[] | null; history: Record<string, FocusDayStats> },
  day: { key: string; dayIndex: number }, seed: FocusWeekDay[], onlyNote = false,
): FocusClose | null {
  if (isDayClosed(saved.closed, day.key)) return null;
  if (onlyNote) return { closed: day.key };
  const { archived, nextWeek } = closeOutFocusDay(weekOrSeed(saved.week, seed), day.dayIndex, seed);
  // A night session may already sit on this day (a close-out that was late): the day's own count is added to it, not put over it.
  const history = archived ? addDay(saved.history, day.key, archived) : undefined;
  return { closed: day.key, sessions: 0, week: nextWeek, ...(history ? { history } : {}) };
}
