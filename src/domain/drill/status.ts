import { dayNumber, drillDayKey, keyOfDay } from '@/domain/drill/calendar';
import type { DrillState } from '@/domain/drill/types';

/*
 * Whether today's session is still waiting, and the streak. Kept apart from the plan so the gate, which is in the main
 * bundle, doesn't carry the session's logic.
 */

/** Whether Haus waits for the session today: not once today's is done or skipped. */
export function isDrillDue(state: DrillState, now: Date = new Date()): boolean {
  const day = state.days[drillDayKey(now)];
  return !day || day.status === 'open';
}

/** Days in a row with the session done, up to today (today still open doesn't break it; a skip or a missed day does). */
export function drillStreak(state: DrillState, now: Date = new Date()): number {
  const today = drillDayKey(now);
  let n = dayNumber(today);
  if (state.days[today]?.status !== 'done') n -= 1;
  let streak = 0;
  while (state.days[keyOfDay(n)]?.status === 'done') {
    streak += 1;
    n -= 1;
  }
  return streak;
}
