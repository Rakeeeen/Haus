import { coversDay, dayKey, isOpen, isOverdue, sortTasks } from '@/domain/work/tasks';
import type { Task } from '@/domain/work/types';

/**
 * A guest's tasks as today asks of them: what is open for today or late (late first), what was finished today, and all of
 * theirs, open ones ahead. `touched` are the tasks they put time into, theirs even when no longer given to them.
 */
export function guestTasks(tasks: readonly Task[], uid: string, today: string, touched: Readonly<Record<string, unknown>> = {}) {
  const theirs = sortTasks(tasks.filter((t) => t.assigneeUids.includes(uid) || t.createdByUid === uid || t.id in touched));
  const mine = theirs.filter((t) => t.assigneeUids.includes(uid));
  const due = mine.filter((t) => isOpen(t) && (isOverdue(t, today) || coversDay(t, today)));
  return {
    due: [...due.filter((t) => isOverdue(t, today)), ...due.filter((t) => !isOverdue(t, today))],
    done: mine.filter((t) => t.status === 'done' && !!t.doneAt && dayKey(new Date(t.doneAt)) === today),
    all: [...theirs.filter(isOpen), ...theirs.filter((t) => !isOpen(t))],
  };
}
