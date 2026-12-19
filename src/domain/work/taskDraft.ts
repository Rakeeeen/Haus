import { OWNER_KEY } from '@/domain/work/sharing';
import type { Sprint, Task } from '@/domain/work/types';

/** What the task editor is for: an existing task, or a new one that starts with `defaults`. */
export type TaskEditing = { kind: 'edit'; task: Task } | { kind: 'new'; defaults: Partial<Task> };

export type TaskDraft = Pick<Task, 'title' | 'status' | 'priority' | 'date' | 'endDate' | 'projectIds' | 'sprintId' | 'assigneeUids' | 'description'>;

/** What the editor starts with. A task is always for someone: with nobody on it, it is Hamed's. */
export function taskDraftOf(editing: TaskEditing): TaskDraft {
  const t: Partial<Task> = editing.kind === 'edit' ? editing.task : editing.defaults;
  return {
    title: t.title ?? '', status: t.status ?? 'todo', priority: t.priority ?? null, date: t.date ?? null, endDate: t.endDate ?? null,
    projectIds: t.projectIds?.length ? t.projectIds : t.projectId ? [t.projectId] : [],
    assigneeUids: t.assigneeUids?.length ? t.assigneeUids : [OWNER_KEY], description: t.description ?? '', sprintId: t.sprintId ?? null,
  };
}

/** Why a draft can't be saved yet, or null when it can. */
export function taskDraftProblem(draft: TaskDraft): 'no-title' | 'ends-before-start' | null {
  if (!draft.title.trim()) return 'no-title';
  if (draft.date && draft.endDate && draft.endDate < draft.date) return 'ends-before-start';
  return null;
}

/** The draft as it is saved: trimmed, someone's, and out of any sprint whose project the task has left. */
export function finishedTaskDraft(draft: TaskDraft, sprints: readonly Sprint[]): TaskDraft {
  const sprint = sprints.find((s) => s.id === draft.sprintId);
  return {
    ...draft,
    sprintId: sprint && !draft.projectIds.includes(sprint.projectId) ? null : draft.sprintId,
    title: draft.title.trim(),
    assigneeUids: draft.assigneeUids.length ? draft.assigneeUids : [OWNER_KEY],
  };
}
