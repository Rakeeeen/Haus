import { addTaskTime, type TaskTime } from '@/domain/focus/taskTime';
import { weekOrSeed, type FocusDayStats, type FocusWeekDay } from '@/domain/focus/week';

/** Rules for a focus session. */

/**
 * A break is 20% of the focus time just completed (base + overtime),
 * rounded, never shorter than a minute.
 *   25m focus → 5m    ·   50m → 10m   ·   3m → 1m
 */
export function breakMinutesFor(focusGainedMinutes: number): number {
  return Math.max(1, Math.round(focusGainedMinutes * 0.2));
}

/**
 * The name of something that happened to a session. Every open Haus counts the timer and announces what it sees, so the
 * name comes from the event itself, never from who noticed it: said by three of them, it is still one notification.
 */
export const focusEventId = (type: FocusNotification['type'], sessionId: string | undefined): string =>
  (sessionId ? `${type}:${sessionId}` : crypto.randomUUID());

/** What happened in a focus session, for the notifications to say. */
export interface FocusNotification {
  /** One per event (`focusEventId`), so each is said once. */
  id: string;
  type: 'focus_timer_up' | 'focus_complete' | 'break_complete';
  /** The session's goal, in minutes. */
  focusMinutes: number;
  /** Time past the goal, in seconds (0 unless the session ran over). */
  overtimeSeconds: number;
  /** Minutes actually focused in a saved session — less than the goal when it was ended early. Only on `focus_complete`. */
  focusedMinutes?: number;
  at: string;             // ISO
}

/** One finished session in today's log. */
export interface FocusLogEntry {
  /** The session's own id, so it is never written twice (SPEC 6.17). Older lines have none. */
  id?: string;
  /** The day it counts on, as a `toDateString()` (SPEC 6.15). Older lines have none. */
  day?: string;
  time: string;
  duration: number;
  /** The task it was on, when one was picked. */
  taskId?: string;
}

/** The week with one more session, of `focusedMinutes`, counted on day `dayIndex`. Doesn't mutate `week`. */
export function recordSession(week: FocusWeekDay[], dayIndex: number, focusedMinutes: number): FocusWeekDay[] {
  return week.map((day, i) =>
    i === dayIndex ? { ...day, sessions: day.sessions + 1, minutes: (day.minutes || 0) + focusedMinutes } : day,
  );
}

/** What the timer is doing: all five numbers that describe it at an instant. */
export interface TimerState {
  /** Seconds left in the current session or break. */
  timeLeft: number;
  /** Seconds past the end of a focus session. */
  overtime: number;
  isOvertime: boolean;
  running: boolean;
  mode: 'focus' | 'break';
  /** How long a break was set for. It travels with the timer: a package's break depends on how long the focus ran. */
  breakMinutes?: number;
}

/** A snapshot of the timer kept in Firestore, so a reload (or another device) can pick it up. */
export interface FocusCheckpoint extends TimerState {
  /** Which tab wrote it, so a tab can tell its own echo from a change made elsewhere. */
  writtenBy?: string;
  /** The session's own id, carried into its log line. */
  id?: string;
  /** The session's package (domain/focus/packages.ts) and task, so another device finishes it the same way. */
  packageId?: string;
  taskId?: string;
  /** When (ms since 1970) the numbers above were true. A reader adds the seconds since then to a running timer (`advanceTimer`),
   *  which is what lets the heartbeat be slow: nobody has to wait for the next write to know what the timer shows now. */
  at?: number;
}

/**
 * The longest stretch a running snapshot is carried forward. A live tab writes a checkpoint every `CHECKPOINT_HEARTBEAT_MS`, so a
 * snapshot older than this comes from a tab that is gone (closed, crashed, asleep): its timer stops where that tab last saw it
 * instead of counting through hours nobody was there.
 */
export const CHECKPOINT_MAX_ADVANCE_S = 150;

/** How often a running timer's tab refreshes the checkpoint (it is also written on every start/pause/save and when the tab is hidden). */
export const CHECKPOINT_HEARTBEAT_MS = 60_000;

/**
 * The timer as it is `now`, from a snapshot taken at `at`: a running one is carried forward by the seconds since (at most
 * `CHECKPOINT_MAX_ADVANCE_S`); a paused one, or a snapshot with no `at` (written before this existed), is as it was written.
 */
export function advanceTimer(state: TimerState, at: number | undefined, now: number): TimerState {
  if (!state.running || typeof at !== 'number') return state;
  const elapsed = Math.min(CHECKPOINT_MAX_ADVANCE_S, Math.max(0, Math.floor((now - at) / 1000)));
  if (elapsed === 0) return state;
  return state.isOvertime
    ? { ...state, overtime: state.overtime + elapsed }
    : { ...state, timeLeft: Math.max(0, state.timeLeft - elapsed) };
}

/** Nothing running: a fresh focus session waiting to start. */
export const idleTimer = (focusMinutes: number): TimerState => ({
  timeLeft: focusMinutes * 60, overtime: 0, isOvertime: false, running: false, mode: 'focus',
});

/** A new focus session, already counting down. */
export const newSessionTimer = (focusMinutes: number): TimerState => ({ ...idleTimer(focusMinutes), running: true });

/** A break of `breakMinutes`, already counting down. */
export const breakTimer = (breakMinutes: number): TimerState => ({
  timeLeft: breakMinutes * 60, overtime: 0, isOvertime: false, running: true, mode: 'break', breakMinutes,
});

/** Minutes of focus in a session whose timer ran out and then ran on for `overtimeSeconds`. */
export const minutesWithOvertime = (focusMinutes: number, overtimeSeconds: number): number =>
  focusMinutes + Math.floor(overtimeSeconds / 60);

/** Whole minutes of focus in a session saved before (or after) its end. Under one is nothing to record (SPEC 6.4). */
export const minutesSoFar = (focusMinutes: number, timeLeftSeconds: number, overtimeSeconds: number): number =>
  Math.max(0, Math.floor((focusMinutes * 60 - timeLeftSeconds + overtimeSeconds) / 60));

/** Whole minutes of focus that starting over, or resetting, would throw away unrecorded. A break's session is already saved. */
export const minutesAtStake = (focusMinutes: number, { mode, timeLeft, overtime }: Pick<TimerState, 'mode' | 'timeLeft' | 'overtime'>): number =>
  (mode === 'focus' ? Math.floor((focusMinutes * 60 - timeLeft + overtime) / 60) : 0);

/** A session that has just finished: which day of the week it counts on, its log line, and what is announced. */
export interface FinishedSession {
  dayIndex: number;
  entry: FocusLogEntry;
  notification: FocusNotification;
}

/**
 * What saving a finished session writes, from what the server holds: null when another device got there first — its line is
 * in the log already, or (for one the app ends by itself, not `pressed`) the checkpoint is cleared or already on its break.
 * The session is added to the count, the log, the week and its task's time, and the timer becomes `nextCheckpoint`.
 */
export function sessionSavedOnce(
  saved: { checkpoint: unknown; sessions: unknown; logs: FocusLogEntry[] | undefined; week: FocusWeekDay[] | undefined; history?: Record<string, FocusDayStats>; taskTime: TaskTime | undefined },
  session: FinishedSession,
  seed: FocusWeekDay[],
  nextCheckpoint: FocusCheckpoint | null = null,
  { pressed = false, past = false }: { pressed?: boolean; past?: boolean } = {},
) {
  const current = saved.checkpoint as FocusCheckpoint | null | undefined;
  if (session.entry.id && saved.logs?.some((line) => line.id === session.entry.id)) return null;
  if (!(pressed && session.entry.id) && (!current || current.mode === 'break')) return null;
  // A day already closed (the session ended before a Fajr that has passed): its history takes it, not the running week.
  const day = session.entry.day ?? '';
  const before = saved.history?.[day];
  const counted = past && day
    ? { history: { ...saved.history, [day]: { sessions: (before?.sessions || 0) + 1, minutes: (before?.minutes || 0) + session.entry.duration } } }
    : { sessions: (Number(saved.sessions) || 0) + 1, week: recordSession(weekOrSeed(saved.week ?? null, seed), session.dayIndex, session.entry.duration) };
  return {
    checkpoint: nextCheckpoint,
    ...counted,
    logs: [session.entry, ...(saved.logs || [])],
    notification: session.notification,
    taskTime: addTaskTime(saved.taskTime || {}, session.entry.taskId, session.entry.duration, new Date(session.notification.at)),
  };
}
