import type { PackageId } from '@/domain/focus/packages';
import type { FocusLogEntry } from '@/domain/focus/session';
import type { FocusDayStats, FocusWeekDay } from '@/domain/focus/week';

/** What the timer offers to every screen that shows or drives it (usePomodoro). */
export interface PomodoroContextType {
  timeLeft: number;
  overtime: number;
  isOvertime: boolean;
  running: boolean;
  mode: 'focus' | 'break';
  sessions: number;
  weekStats: FocusWeekDay[];
  logs: FocusLogEntry[];
  history: Record<string, FocusDayStats & { logs?: FocusLogEntry[] }>;
  todayIdx: number;
  /** The day sessions count on now (a `toDateString()`). */
  dayKey: string;
  /** A session left running with everything closed, long ago: the minutes to ask about, or null. */
  away: { counted: number; seen: number } | null;
  answerAway: (wasFocusing: boolean) => void;
  focusDuration: number;
  breakDuration: number;
  packageId: PackageId;
  taskId: string | undefined;
  /** The timer on screen is the saved one (the server has answered). */
  hydrated: boolean;
  /** Focus was opened on purpose in the night (Isha to Fajr), so sessions can start; they count on the day that closed. */
  nightOpen: boolean;
  openNight: () => void;
  /** Picks how the next session runs; only while nothing is on the timer. */
  choosePackage: (id: PackageId) => void;
  /** Puts the session (running or about to) on a task, or on none. */
  setTask: (taskId: string | undefined) => void;
  /** The task on the timer was finished: its session ends into the break, and the task comes off. */
  endForTask: () => void;
  /** Starts a session on a task; if one is already on the timer, moves it to that task. */
  startOnTask: (taskId: string) => void;
  setWeekStats: (v: FocusWeekDay[]) => void;
  start: () => void;
  pause: () => void;
  reset: () => void;
  startBreak: () => void;
  startNewSession: () => void;
  skipBreak: () => void;
  saveProgress: () => void;
}
