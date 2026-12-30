import { arabicCount, arabicDuration, SESSION } from '@/domain/arabicCount';
import { tr, byLang } from '@/lib/i18n';
import { dayKey, isOpen } from '@/domain/work/tasks';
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

/** All the minutes spent on these tasks: a project's, from its tasks'. */
export const minutesOnTasks = (all: TaskTime, tasks: ReadonlyArray<{ id: string }>): number =>
  tasks.reduce((sum, task) => sum + (all[task.id]?.minutes ?? 0), 0);

/** Minutes of focus, short: "2h 15m". */
export function durationLabel(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const time = [hours && `${hours}h`, (minutes || !hours) && `${minutes}m`].filter(Boolean).join(' ');
  return byLang(time, arabicDuration(total));
}

/** A time in Arabic in the fewest letters ("2:05 س", "25 د"), for a space too narrow for the spoken words. */
export const briefDuration = (total: number): string =>
  total < 60 ? `${total} د` : `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')} س`;

/** A task's time as it reads: "2h 15m · 4 sessions". */
export function taskTimeLabel(spent: TaskTime[string] | undefined): string {
  if (!spent) return tr('No focus yet');
  const sessions = spent.sessions === 1 ? '1 session' : `${spent.sessions} sessions`;
  return `${durationLabel(spent.minutes)} · ${byLang(sessions, arabicCount(spent.sessions, SESSION))}`;
}

const LABEL_LENGTH = 48;

/**
 * The tasks a session can be for: those the Tasks page is listing (`shown`), in its order, without the finished and dropped
 * ones. The chosen one, while still open, stays even when it isn't among them (from `all`), so a session is never logged on a
 * hidden task.
 */
export function focusTaskOptions(shown: readonly Task[], all: readonly Task[], chosen: string | undefined): { value: string; label: string }[] {
  const offered = shown.filter(isOpen);
  const kept = chosen && !offered.some((t) => t.id === chosen) ? all.filter((t) => t.id === chosen && isOpen(t)) : [];
  return [...kept, ...offered]
    .map((t) => ({ value: t.id, label: t.title.length > LABEL_LENGTH ? `${t.title.slice(0, LABEL_LENGTH - 1)}…` : t.title }));
}
