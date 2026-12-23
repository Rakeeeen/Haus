import { auth } from '@/data/firebase';
import type { Task } from '@/domain/work/types';

/** The Worker's address (worker/README.md); without it, Slack is simply not told. */
const WORKER_URL = import.meta.env.VITE_WORKER_URL as string | undefined;

export type TaskBefore = Pick<Task, 'status' | 'date' | 'endDate' | 'priority' | 'assigneeUid' | 'assigneeUids'>;

/**
 * Tells the Worker a task was made (`before` null) or changed, so it can message the people concerned on Slack. It reads the
 * task itself; only what it was before is sent. Best effort: a message that can't go never gets in the way of the change.
 */
export function tellSlack(taskId: string, before: TaskBefore | null): void {
  if (!WORKER_URL) return;
  const user = auth.currentUser;
  if (!user) return;
  const was = before && { status: before.status, date: before.date, endDate: before.endDate, priority: before.priority, assigneeUid: before.assigneeUid, assigneeUids: before.assigneeUids };
  void user.getIdToken()
    .then((token) => fetch(`${WORKER_URL.replace(/\/+$/, '')}/task`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ taskId, before: was }) }))
    .catch((error) => console.warn('Slack was not told:', error instanceof Error ? error.message : error));
}
