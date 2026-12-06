import { usePreference } from '@/data/usePreference';
import { TASK_STATUSES } from '@/domain/work/tasks';
import type { TaskStatus } from '@/domain/work/types';
import { manyOf } from '@/lib/useStoredState';

const isStatuses = manyOf<TaskStatus>(TASK_STATUSES.map((s) => s.value));

/**
 * The statuses chosen in the Tasks page's Status filter (none chosen: all). It is one choice, kept with the account: the
 * page lists those tasks, and Home's big card follows it (`domain/work/tasks.ts` `homeStatuses`).
 */
export function useHubTaskStatuses(): [TaskStatus[], (value: TaskStatus[]) => void] {
  return usePreference<TaskStatus[]>('work_hub_task_statuses', [], isStatuses);
}
