import { isInProject } from '@/domain/work/sharing';

/** What goes with a project: the tasks that are in it and nowhere else. One that is in another too only leaves this one. */
export function splitTasks<T extends { projectIds: string[] }>(tasks: readonly T[], projectId: string): { deleted: T[]; unlinked: T[] } {
  const here = tasks.filter((t) => isInProject(t, projectId));
  return { deleted: here.filter((t) => t.projectIds.length === 1), unlinked: here.filter((t) => t.projectIds.length > 1) };
}
