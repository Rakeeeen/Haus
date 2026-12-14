import { compareTasks, isOpen } from '@/domain/work/tasks';
import type { Task } from '@/domain/work/types';

/** All the focus ever spent on each task, by task id. Kept with its owner's own values, not on the task. */
export type TaskTime = Record<string, { minutes: number; sessions: number }>;

/** `all` with one more session on `taskId`; unchanged when the session had no task. */
export function addTaskTime(all: TaskTime, taskId: string | undefined, minutes: number): TaskTime {
  if (!taskId) return all;
  const before = all[taskId] ?? { minutes: 0, sessions: 0 };
  return { ...all, [taskId]: { minutes: before.minutes + minutes, sessions: before.sessions + 1 } };
}

/** A task's time as it reads: "2h 15m · 4 sessions". */
export function taskTimeLabel(spent: TaskTime[string] | undefined): string {
  if (!spent) return 'No focus yet';
  const hours = Math.floor(spent.minutes / 60);
  const minutes = spent.minutes % 60;
  const time = [hours && `${hours}h`, (minutes || !hours) && `${minutes}m`].filter(Boolean).join(' ');
  return `${time} · ${spent.sessions} ${spent.sessions === 1 ? 'session' : 'sessions'}`;
}

const LABEL_LENGTH = 48;

/** The tasks a session can be for: the person's open ones, plus the chosen one even if it has been finished since. */
export function focusTaskOptions(tasks: readonly Task[], me: string, chosen: string | undefined): { value: string; label: string }[] {
  return tasks
    .filter((t) => t.id === chosen || (isOpen(t) && t.assigneeUids.includes(me)))
    .sort(compareTasks)
    .map((t) => ({ value: t.id, label: t.title.length > LABEL_LENGTH ? `${t.title.slice(0, LABEL_LENGTH - 1)}…` : t.title }));
}
