import { planDay, todayRecord } from '@/domain/drill/plan';
import type { DrillState, StepId, Tool } from '@/domain/drill/types';

/**
 * A step of today's session is through. Once every step of the day's plan is, the day is done. Finishing the same step
 * twice (two devices) counts once.
 */
export function finishStep(state: DrillState, library: readonly Tool[], day: string, step: StepId): DrillState {
  const rec = todayRecord(state, day);
  if (rec.status !== 'open' || rec.done.includes(step)) return state;
  const done = [...rec.done, step];
  const next: DrillState = { ...state, days: { ...state.days, [day]: { status: 'open', done } } };
  const all = planDay(next, library, day).every((s) => done.includes(s));
  return all ? { ...next, days: { ...next.days, [day]: { status: 'done', done } } } : next;
}

/** Skipped on purpose: Haus opens, and the day breaks the streak. A day already done stays done. */
export function skipDay(state: DrillState, day: string): DrillState {
  const rec = todayRecord(state, day);
  if (rec.status === 'done') return state;
  return { ...state, days: { ...state.days, [day]: { status: 'skipped', done: rec.done } } };
}
