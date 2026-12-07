import { weekdayOf } from '@/domain/drill/calendar';
import { settleList } from '@/domain/drill/forecast';
import { reviewTool, todaysTool } from '@/domain/drill/tools';
import { STEP_ORDER, type DayRecord, type DrillState, type StepId, type Tool } from '@/domain/drill/types';

const FRIDAY = 5;

/** Today's record, or an empty open one. */
export function todayRecord(state: DrillState, day: string): DayRecord {
  return state.days[day] ?? { status: 'open', done: [] };
}

/**
 * The day's steps, in order. A step already done today stays in the list even when what called for it has gone (the
 * forecasts are marked, the review moved the tool on), so the count doesn't shrink under him.
 * - settle: forecasts whose day has come, or one marked today (each is kept the moment he answers, before he moves on);
 * - weekly: Fridays, once anything has been settled;
 * - learn and apply: whenever there is a tool;
 * - review: when a learned tool is due;
 * - forecast: every day (he may pass).
 */
export function planDay(state: DrillState, library: readonly Tool[], day: string): StepId[] {
  const done = new Set(todayRecord(state, day).done);
  const today = todaysTool(state, library, day);
  const wanted: Record<StepId, boolean> = {
    settle: settleList(state, day).length > 0,
    weekly: weekdayOf(day) === FRIDAY && state.forecasts.some((f) => f.outcome !== undefined),
    learn: Boolean(today),
    apply: Boolean(today),
    review: Boolean(reviewTool(state, library, day, today?.tool.id)),
    forecast: true,
  };
  return STEP_ORDER.filter((s) => done.has(s) || wanted[s]);
}

/** The first step of today not done yet; null once the day is through. */
export function currentStep(state: DrillState, library: readonly Tool[], day: string): StepId | null {
  const done = new Set(todayRecord(state, day).done);
  return planDay(state, library, day).find((s) => !done.has(s)) ?? null;
}
