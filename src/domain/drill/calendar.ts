import { getLogicalDate } from '@/domain/day';

const DAY_MS = 86_400_000;

/** The session's day key, `YYYY-MM-DD`. The day starts at 04:00, like the rest of Haus. */
export function drillDayKey(now: Date = new Date()): string {
  const d = getLogicalDate(now);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Days since 1970 for a day key: two keys subtract to the days between them. */
export function dayNumber(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
}

export function keyOfDay(n: number): string {
  return new Date(n * DAY_MS).toISOString().slice(0, 10);
}

export function addDays(key: string, days: number): string {
  return keyOfDay(dayNumber(key) + days);
}

/** 0 is Sunday … 5 is Friday. */
export function weekdayOf(key: string): number {
  return new Date(dayNumber(key) * DAY_MS).getUTCDay();
}
