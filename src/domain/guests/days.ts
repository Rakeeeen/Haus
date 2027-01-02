/**
 * A guest's figures as someone looking in reads them. Their own device writes them, and closes a day only when it is next
 * opened: so what is stored may still be an earlier day's.
 */

/** One of a person's stored values, with when it was written; `failed` when it could not be read. */
export interface Stored<T> { value: T | undefined; updatedAt: string; failed?: boolean }

const dayOf = (iso: string): string => new Date(iso).toDateString();

/** A count that belongs to the day it was written on (glasses, sessions): today's, or 0. */
export const countToday = (stored: Stored<number> | undefined, now: Date = new Date()): number =>
  (stored && dayOf(stored.updatedAt) === now.toDateString() ? Number(stored.value) || 0 : 0);

/**
 * The last `count` days of a figure, oldest first, each with its date. `history` is by `toDateString()`; `live` is the count
 * still standing on the guest's device and the day it was written, which the history doesn't have yet.
 */
export function lastDays(
  history: Readonly<Record<string, number>>, live: { value: number; at: string } | null, count: number, now: Date = new Date(),
): Array<{ day: Date; value: number }> {
  return Array.from({ length: count }, (_, i) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (count - 1 - i));
    const key = day.toDateString();
    const standing = live && dayOf(live.at) === key ? live.value : 0;
    return { day, value: Math.max(history[key] ?? 0, standing) };
  });
}
