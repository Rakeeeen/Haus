/** What a day left behind, as the daily history keeps it. */
export interface DaySnapshot { water: number; focus: number; workout: number }

/** "2026-11-09" for a Date, as the daily history is keyed (the UTC date, like every other key written there). */
export const historyKey = (d: Date): string => d.toISOString().slice(0, 10);
