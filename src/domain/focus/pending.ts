import { recordSession, type FinishedSession, type FocusLogEntry } from '@/domain/focus/session';
import type { FocusWeekDay } from '@/domain/focus/week';

/**
 * Sessions finished while the server couldn't be reached (SPEC 6.17): kept whole on the device, shown over what is saved,
 * and saved once when it can be. Never as numbers to add later: added twice, or after the day had closed, they miscounted.
 */

/** Those the saved log doesn't hold yet. */
export const unsaved = (pending: readonly FinishedSession[], logs: readonly FocusLogEntry[]): FinishedSession[] =>
  pending.filter((session) => !session.entry.id || !logs.some((line) => line.id === session.entry.id));

/** What is saved, with those waiting counted in; only today's (`day`) add to today's count and the week. */
export function withPending(
  saved: { sessions: number; logs: FocusLogEntry[]; week: FocusWeekDay[] },
  pending: readonly FinishedSession[],
  day: string,
): { sessions: number; logs: FocusLogEntry[]; week: FocusWeekDay[] } {
  return unsaved(pending, saved.logs).reduce((shown, session) => {
    const today = session.entry.day === day;
    return {
      sessions: shown.sessions + (today ? 1 : 0),
      logs: [session.entry, ...shown.logs],
      week: today ? recordSession(shown.week, session.dayIndex, session.entry.duration) : shown.week,
    };
  }, saved);
}
