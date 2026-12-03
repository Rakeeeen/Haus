import { usePreference } from '@/data/usePreference';

/** Whose tasks to show: 'mine', 'all', or one person's key (see domain/work/whose.ts). */
export type Whose = string;

/** Which screen's choice: the Tasks hub (which Home's card follows) or the All tasks page, which keeps its own. */
export type WhoseScope = 'hub' | 'all';

const KEYS: Record<WhoseScope, string> = { hub: 'work_whose', all: 'work_tasks_whose' };

const isText = (value: unknown): value is string => typeof value === 'string' && value.length > 0;

/** The choice is remembered with the account (`usePreference`). The Tasks hub and the Home card share one; the All tasks page has its own, so neither follows the other. */
export function useWhoseTasks(scope: WhoseScope = 'hub'): [Whose, (value: Whose) => void] {
  return usePreference<Whose>(KEYS[scope], 'mine', isText);
}
