/**
 * Coming back to a timer no device has had open (SPEC 6.12): the closed time counts. It never runs past a Fajr, and more
 * than two hours after the session was to end, it asks whether that time was focus at all.
 */
import { getDayMoments, type PrayerTimes } from '@/domain/devotion/prayer';
import { packageBreakMinutes, packageOf } from '@/domain/focus/packages';
import { advanceTimer, breakTimer, CHECKPOINT_MAX_ADVANCE_S, minutesSoFar, type FocusCheckpoint, type TimerState } from '@/domain/focus/session';

const ASK_AFTER_MS = 2 * 60 * 60 * 1000;

export type Away =
  /** The timer goes on from `state`. */
  | { kind: 'carry'; state: TimerState }
  /** A session ended while away (at `endedAt`): record `minutes`, then `next` (its break, if any is left) or rest. */
  | { kind: 'finish'; minutes: number; overtime: number; endedAt: number; next: TimerState | null }
  /** Long after: `counted` minutes (ended at `endedAt`) if he says he was focusing, `seen` (by `seenAt`) if not. */
  | { kind: 'ask'; counted: number; seen: number; overtime: number; endedAt: number; seenAt: number }
  /** A break that has run out. */
  | { kind: 'idle' };

/** The first Fajr after `from`. */
function fajrAfter(from: number, times: PrayerTimes | undefined): number {
  const today = getDayMoments(times, new Date(from)).fajr;
  return today > from ? today : getDayMoments(times, new Date(from + 24 * 60 * 60 * 1000)).fajr;
}

export function afterAway(cp: FocusCheckpoint, now: Date, times: PrayerTimes | undefined): Away {
  const at = cp.at;
  // Paused, or seen a moment ago by a device that is still there: as before.
  if (!cp.running || typeof at !== 'number' || now.getTime() - at <= CHECKPOINT_MAX_ADVANCE_S * 1000) {
    return { kind: 'carry', state: advanceTimer(cp, at, now.getTime()) };
  }
  if (cp.mode === 'break') {
    const left = cp.timeLeft - Math.floor((now.getTime() - at) / 1000);
    return left > 0 ? { kind: 'carry', state: { ...cp, timeLeft: left } } : { kind: 'idle' };
  }

  const pkg = packageOf(cp.packageId);
  const fajr = fajrAfter(at, times);
  const end = Math.min(now.getTime(), fajr);
  const elapsed = Math.floor((end - at) / 1000);
  // When the session was to end: its focus running out (long past, for one already in overtime).
  const due = cp.isOvertime ? at - cp.overtime * 1000 : at + cp.timeLeft * 1000;
  const length = pkg.focusMinutes;
  const seen = minutesSoFar(length, cp.timeLeft, cp.overtime);
  const remaining = cp.isOvertime ? 0 : Math.max(0, cp.timeLeft - elapsed);
  // Only the open session runs on past its goal.
  const overtime = pkg.breakMinutes === null ? Math.max(0, elapsed + (cp.isOvertime ? cp.overtime : -cp.timeLeft)) : 0;
  const counted = minutesSoFar(length, remaining, overtime);

  // A package stops when its focus runs out; the open session when the time counted does.
  const endedAt = pkg.breakMinutes === null ? end : Math.min(end, due);
  if (now.getTime() - due > ASK_AFTER_MS) return { kind: 'ask', counted, seen, overtime, endedAt, seenAt: at };

  if (pkg.breakMinutes !== null && end >= due) {
    const rest = packageBreakMinutes(pkg, length) * 60 - Math.floor((now.getTime() - due) / 1000);
    return { kind: 'finish', minutes: length, overtime: 0, endedAt, next: rest > 0 ? { ...breakTimer(rest / 60), timeLeft: rest } : null };
  }
  if (now.getTime() >= fajr) return { kind: 'finish', minutes: counted, overtime, endedAt, next: null };
  const state: TimerState = end >= due
    ? { ...cp, timeLeft: 0, isOvertime: true, overtime }
    : { ...cp, timeLeft: cp.timeLeft - elapsed };
  return { kind: 'carry', state };
}
