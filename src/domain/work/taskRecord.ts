import { OWNER_KEY } from '@/domain/work/sharing';
import type { Task, TaskStatus } from '@/domain/work/types';

/**
 * A task as it is stored, and the two changes that are worked out rather than typed. Nothing of the screens is imported:
 * the Worker makes and moves Claude's tasks with these too (worker/src/claude.js).
 */

export const nextTaskNo = (tasks: readonly Task[]): number => tasks.reduce((max, t) => Math.max(max, t.no), 0) + 1;

/** A blank task for the editor, dated `day`. */
export function blankTask(no: number, day: string | null, now: Date = new Date()): Omit<Task, 'id'> {
  const at = now.toISOString();
  return {
    no, title: '', status: 'todo', priority: null, date: day, endDate: null, projectId: null, projectIds: [], assignee: null,
    assigneeUid: null, assigneeUids: [OWNER_KEY], createdByUid: null, viewerUids: [], tags: [], description: '', createdAt: at, updatedAt: at, doneAt: null, sprintId: null,
  };
}

/**
 * What a task becomes when it is moved to `status` (dragged to another column, say): the status, when it
 * was last changed, and when it was finished — cleared again if it is reopened.
 */
export function moveToStatus(task: Task, status: TaskStatus, now: Date = new Date()): Pick<Task, 'status' | 'doneAt' | 'updatedAt'> {
  const at = now.toISOString();
  return {
    status,
    updatedAt: at,
    doneAt: status === 'done' ? (task.status === 'done' ? task.doneAt : at) : null,
  };
}
