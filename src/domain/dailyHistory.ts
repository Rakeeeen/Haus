/** What a day left behind, as the daily history keeps it. */
export interface DaySnapshot { water: number; focus: number; workout: number }

/** "2026-11-09" for a Date, as the daily history is keyed (the UTC date, like every other key written there). */
export const historyKey = (d: Date): string => d.toISOString().slice(0, 10);

/** The history with the day `key` raised to these numbers: a day's record only ever grows. */
export function raiseDay(history: Readonly<Record<string, DaySnapshot>>, key: string, { water = 0, focus = 0 }: Partial<DaySnapshot>): Record<string, DaySnapshot> {
  const before = history[key] ?? { water: 0, focus: 0, workout: 0 };
  return { ...history, [key]: { water: Math.max(before.water, water), focus: Math.max(before.focus, focus), workout: before.workout } };
}

/** The history key of a water day (its `toDateString()`), read at noon so the UTC date is that day's. */
export const waterHistoryKey = (dayKey: string): string => historyKey(new Date(new Date(dayKey).getTime() + 12 * 60 * 60 * 1000));
