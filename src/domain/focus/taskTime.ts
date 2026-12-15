import { arabicCount, arabicDuration, SESSION } from '@/domain/arabicCount';
import { tr, byLang } from '@/lib/i18n';
import { compareTasks, coversDay, dayKey, isOpen } from '@/domain/work/tasks';
import type { Task } from '@/domain/work/types';

/**
 * All the focus ever spent on each task, by task id. Kept with its owner's own values, not on the task. `days` splits the
 * minutes by the day they were spent ("YYYY-MM-DD"), so a sprint can count its own; time from before it was kept has none.
 */
export type TaskTime = Record<string, { minutes: number; sessions: number; days?: Record<string, number> }>;

/** `all` with one more session on `taskId`, spent at `at`; unchanged when the session had no task. */
export function addTaskTime(all: TaskTime, taskId: string | undefined, minutes: number, at: Date = new Date()): TaskTime {
  if (!taskId) return all;
  const before = all[taskId] ?? { minutes: 0, sessions: 0 };
  const day = dayKey(at);
  const days = { ...before.days, [day]: (before.days?.[day] ?? 0) + minutes };
  return { ...all, [taskId]: { minutes: before.minutes + minutes, sessions: before.sessions + 1, days } };
}

/** Minutes of focus, short: "2h 15m". */
export function durationLabel(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const time = [hours && `${hours}h`, (minutes || !hours) && `${minutes}m`].filter(Boolean).join(' ');
  return byLang(time, arabicDuration(total));
}

/** A task's time as it reads: "2h 15m · 4 sessions". */
export function taskTimeLabel(spent: TaskTime[string] | undefined): string {
  if (!spent) return tr('No focus yet');
  const sessions = spent.sessions === 1 ? '1 session' : `${spent.sessions} sessions`;
  return `${durationLabel(spent.minutes)} · ${byLang(sessions, arabicCount(spent.sessions, SESSION))}`;
}

const LABEL_LENGTH = 48;

/**
 * The tasks a session can be for: the person's open ones dated today (a task that spans days counts on each of them), plus
 * the chosen one even if it has been finished or belongs to another day, so a session is never logged on a hidden task.
 */
export function focusTaskOptions(tasks: readonly Task[], me: string, chosen: string | undefined, now: Date = new Date()): { value: string; label: string }[] {
  const today = dayKey(now);
  return tasks
    .filter((t) => t.id === chosen || (isOpen(t) && t.assigneeUids.includes(me) && coversDay(t, today)))
    .sort(compareTasks)
    .map((t) => ({ value: t.id, label: t.title.length > LABEL_LENGTH ? `${t.title.slice(0, LABEL_LENGTH - 1)}…` : t.title }));
}
