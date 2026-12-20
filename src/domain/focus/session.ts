import { addTaskTime, type TaskTime } from '@/domain/focus/taskTime';

/** Rules for a focus session. */

/**
 * A break is 20% of the focus time just completed (base + overtime),
 * rounded, never shorter than a minute.
 *   25m focus → 5m    ·   50m → 10m   ·   3m → 1m
 */
export function breakMinutesFor(focusGainedMinutes: number): number {
  return Math.max(1, Math.round(focusGainedMinutes * 0.2));
}

/** One day of Focus: how many sessions were finished and how many minutes they added up to. */
export interface FocusDayStats {
  sessions: number;
  minutes: number;
}

/** A day in the Focus week array. The seed data only has `sessions`; `minutes` appears once something is logged. */
export interface FocusWeekDay {
  day?: string;
  sessions: number;
  minutes?: number;
}

/** What the app tells the Discord bot happened in a focus session; the bot turns it into a message. */
export interface FocusNotification {
  /** Unique per event, so the bot posts each one once. */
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

/** The week as stored, or `seed` when what is stored isn't a full week (a missing or half-written value). */
export function weekOrSeed(stored: unknown, seed: FocusWeekDay[]): FocusWeekDay[] {
  return Array.isArray(stored) && stored.length === 7 ? (stored as FocusWeekDay[]) : seed;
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
}

/** A snapshot of the timer kept in Firestore, so a reload (or another device, or the bot) can pick it up. */
export interface FocusCheckpoint extends TimerState {
  /** Which tab (or the bot) wrote it, so a tab can tell its own echo from a change made elsewhere. */
  writtenBy?: string;
  /** The session's package (domain/focus/packages.ts) and task, so another device or the bot finishes it the same way. */
  packageId?: string;
  taskId?: string;
  /** Set when the session was started in the focus night (Isha to Fajr): the day it counts toward, as a `toDateString()`. */
  night?: string;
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
  timeLeft: breakMinutes * 60, overtime: 0, isOvertime: false, running: true, mode: 'break',
});

/** Minutes of focus in a session whose timer ran out and then ran on for `overtimeSeconds`. */
export const minutesWithOvertime = (focusMinutes: number, overtimeSeconds: number): number =>
  focusMinutes + Math.floor(overtimeSeconds / 60);

/** Minutes of focus so far in a session saved before (or after) its end — at least one. */
export const minutesSoFar = (focusMinutes: number, timeLeftSeconds: number, overtimeSeconds: number): number =>
  Math.max(1, Math.floor((focusMinutes * 60 - timeLeftSeconds + overtimeSeconds) / 60));

/** Friday (Mon = 0 … Sun = 6) — the last day of the Focus week: its Isha close-out starts the next week. */
const LAST_WEEKDAY_INDEX = 4;

/**
 * Closing out a focus day at Isha: what goes into the history (nothing, if no session was done) and what the week shows
 * after it — today's slot zeroed, or, after Friday's Isha, the whole week started fresh from `seed`.
 */
export function closeOutFocusDay(
  week: FocusWeekDay[],
  dayIndex: number,
  seed: FocusWeekDay[],
): { archived: FocusDayStats | null; nextWeek: FocusWeekDay[] } {
  const today = week[dayIndex] || { sessions: 0, minutes: 0 };
  return {
    archived: today.sessions > 0 ? { sessions: today.sessions, minutes: today.minutes || 0 } : null,
    nextWeek: dayIndex === LAST_WEEKDAY_INDEX ? seed : week.map((day, i) => (i === dayIndex ? { sessions: 0, minutes: 0 } : day)),
  };
}

/** The history with one more session of `minutes` on `dayKey`, which keeps whatever else the day holds. Doesn't mutate `history`. */
export function addToDay<T extends FocusDayStats>(history: Record<string, T>, dayKey: string, minutes: number): Record<string, T> {
  const day = history[dayKey];
  return { ...history, [dayKey]: { ...day, sessions: (day?.sessions || 0) + 1, minutes: (day?.minutes || 0) + minutes } as T };
}

/** A session that has just finished: which day of the week it counts on, its log line, and what the bot is told. */
export interface FinishedSession {
  dayIndex: number;
  /** A session started in the focus night: the closed day it counts toward. It goes to that day's history and nowhere live. */
  nightOf?: string;
  entry: FocusLogEntry;
  notification: FocusNotification;
}

/**
 * What saving a session the app finishes by itself (a package running out, Isha) writes, from what the server holds: null when
 * another device got there first (the checkpoint is cleared, or already on its break). The session is added to the count, the
 * log, the week and its task's time, and the timer becomes `nextCheckpoint`. A night session (`nightOf`) is added to its closed
 * day's history instead: that day's live count was zeroed at Isha and is not closed again.
 */
export function sessionSavedOnce(
  saved: {
    checkpoint: unknown; sessions: unknown; logs: FocusLogEntry[] | undefined; week: FocusWeekDay[] | undefined;
    taskTime: TaskTime | undefined; history?: Record<string, FocusDayStats>;
  },
  session: FinishedSession,
  seed: FocusWeekDay[],
  nextCheckpoint: FocusCheckpoint | null = null,
) {
  const current = saved.checkpoint as FocusCheckpoint | null | undefined;
  if (!current || current.mode === 'break') return null;
  const night = session.nightOf;
  return {
    checkpoint: nextCheckpoint,
    sessions: (Number(saved.sessions) || 0) + (night ? 0 : 1),
    logs: night ? saved.logs || [] : [session.entry, ...(saved.logs || [])],
    week: night ? weekOrSeed(saved.week ?? null, seed) : recordSession(weekOrSeed(saved.week ?? null, seed), session.dayIndex, session.entry.duration),
    history: night ? addToDay(saved.history || {}, night, session.entry.duration) : saved.history || {},
    notification: session.notification,
    taskTime: addTaskTime(saved.taskTime || {}, session.entry.taskId, session.entry.duration, new Date(session.notification.at)),
  };
}
