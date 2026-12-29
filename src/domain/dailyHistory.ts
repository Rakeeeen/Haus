/** What a day left behind, as the daily history keeps it. */
export interface DaySnapshot { water: number; focus: number; workout: number }

const two = (n: number): string => String(n).padStart(2, '0');

/** "2026-11-09" for a Date, as the daily history is keyed: this device's date. */
export const historyKey = (d: Date): string => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

/** The history with the day `key` raised to these numbers. What merely shows a day never lowers its record (`setDayWater` does). */
export function raiseDay(history: Readonly<Record<string, DaySnapshot>>, key: string, { water = 0, focus = 0 }: Partial<DaySnapshot>): Record<string, DaySnapshot> {
  const before = history[key] ?? { water: 0, focus: 0, workout: 0 };
  return { ...history, [key]: { water: Math.max(before.water, water), focus: Math.max(before.focus, focus), workout: before.workout } };
}

/** The history with the day's water as it now stands, after a glass was added or taken back. No day is made of nothing. */
export function setDayWater(history: Readonly<Record<string, DaySnapshot>>, key: string, water: number): Record<string, DaySnapshot> {
  const before = history[key];
  if (!before && !water) return history as Record<string, DaySnapshot>;
  return { ...history, [key]: before ? { ...before, water } : { water, focus: 0, workout: 0 } };
}

/** The history key of a water day (its `toDateString()`). */
export const waterHistoryKey = (dayKey: string): string => historyKey(new Date(dayKey));
