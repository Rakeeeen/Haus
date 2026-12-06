import { compareTasks, coversDay, dayKey, isOverdue, isOpen, lastDayOf, OPEN_STATUSES } from '@/domain/work/tasks';
import { isFor } from '@/domain/work/sharing';
import type { Task, TaskStatus } from '@/domain/work/types';

/** What the Tasks card's dots show: today's tasks (done and still open) and the older ones still waiting. */
export interface TaskProgress {
  /** Open tasks that ended before today. */
  carried: number;
  /** Today's tasks already done. */
  done: number;
  /** Today's tasks still to do. */
  open: number;
}

const mine = (task: Task, forMe: string | undefined) => !forMe || isFor(task, forMe);

/**
 * Counts for the dots. `forMe` narrows to one person's tasks, as the card's list does; `now` decides what today is; `statuses`
 * are the ones the card lists (the Tasks page's Status filter), so a task set aside (On hold) that the filter leaves out
 * isn't counted as one to do. Done ones always count: they are the day's progress.
 */
export function taskProgress(tasks: readonly Task[], forMe?: string, now: Date = new Date(), statuses: readonly TaskStatus[] = OPEN_STATUSES): TaskProgress {
  const today = dayKey(now);
  let carried = 0, done = 0, open = 0;
  for (const task of tasks) {
    if (!mine(task, forMe)) continue;
    if (isOverdue(task, today)) { if (statuses.includes(task.status)) carried++; }
    else if (coversDay(task, today)) {
      if (task.status === 'done') done++;
      else if (isOpen(task) && statuses.includes(task.status)) open++;
    }
  }
  return { carried, done, open };
}

/** The task that has waited longest (ended earliest, then by the usual order), or null when nothing is left behind. */
export function oldestCarried(tasks: readonly Task[], forMe?: string, now: Date = new Date(), statuses: readonly TaskStatus[] = OPEN_STATUSES): Task | null {
  const today = dayKey(now);
  const waiting = tasks.filter((task) => mine(task, forMe) && isOverdue(task, today) && statuses.includes(task.status));
  waiting.sort((a, b) => (lastDayOf(a) ?? '').localeCompare(lastDayOf(b) ?? '') || compareTasks(a, b));
  return waiting[0] ?? null;
}
