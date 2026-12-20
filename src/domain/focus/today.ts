import type { FocusLogEntry } from '@/domain/focus/session';

/**
 * Today's sessions, newest first. The log is kept newest first and carries no dates; the day's count does reset each day,
 * so today's are that many from the top.
 */
export const todaysSessions = (logs: readonly FocusLogEntry[], count: number): FocusLogEntry[] => logs.slice(0, Math.max(0, count));

/** The day's focus on one task (or on none): all its sessions together. */
export interface TaskToday {
  taskId: string | undefined;
  minutes: number;
  sessions: number;
  /** When its latest session ended. */
  lastTime: string;
}

/** The day's sessions by task, the one worked on latest first: a task returned to shows once, with what it adds up to. */
export function byTask(sessions: readonly FocusLogEntry[]): TaskToday[] {
  const tasks = new Map<string, TaskToday>();
  // Newest first, so a task's first sight is its latest session and keeps its place.
  for (const { taskId, duration, time } of sessions) {
    const sum = tasks.get(taskId ?? '') ?? { taskId, minutes: 0, sessions: 0, lastTime: time };
    tasks.set(taskId ?? '', { ...sum, minutes: sum.minutes + duration, sessions: sum.sessions + 1 });
  }
  return [...tasks.values()];
}
