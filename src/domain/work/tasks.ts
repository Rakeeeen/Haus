import { isFor, OWNER_KEY } from '@/domain/work/sharing';
import type { Priority, Task, TaskStatus } from '@/domain/work/types';
import { tr } from '@/lib/i18n';

export const TASK_STATUSES: ReadonlyArray<{ value: TaskStatus; label: string }> = [
  { value: 'todo', label: tr('To do') },
  { value: 'doing', label: tr('Doing') },
  { value: 'hold', label: tr('On hold') },
  { value: 'done', label: tr('Done') },
  { value: 'dropped', label: tr('Dropped') },
];

export const PRIORITIES: ReadonlyArray<{ value: Priority; label: string }> = [
  { value: 'high', label: tr('High') },
  { value: 'medium', label: tr('Medium') },
  { value: 'low', label: tr('Low') },
];

const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export const statusLabel = (status: TaskStatus) => TASK_STATUSES.find((s) => s.value === status)?.label ?? status;

/** A date as "YYYY-MM-DD", in the device's own day (the one Notion's "Today" follows too). */
export function dayKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** A "YYYY-MM-DD" back to a date at local midnight. */
export function parseDayKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export const addDays = (key: string, days: number): string => {
  const d = parseDayKey(key);
  d.setDate(d.getDate() + days);
  return dayKey(d);
};

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export const daysBetween = (from: string, to: string): number =>
  Math.round((parseDayKey(to).getTime() - parseDayKey(from).getTime()) / 86_400_000);

/** The statuses of work still to be done. "hold" is started and set aside for a while (a break, an errand). */
/**
 * The statuses Home's big card lists: what is chosen in the Tasks page's Status filter (the same choice, so what is shown
 * there is shown here), or, while nothing is chosen there, the tasks being worked on — To do and Doing; On hold and the
 * finished ones wait for the filter to ask for them.
 */
const WORKED_ON: readonly TaskStatus[] = ['todo', 'doing'];
export const homeStatuses = (chosen: readonly TaskStatus[]): readonly TaskStatus[] => (chosen.length > 0 ? chosen : WORKED_ON);

export const OPEN_STATUSES: readonly TaskStatus[] = ['todo', 'doing', 'hold'];

/** Still to be done: not finished and not dropped. */
export const isOpen = (task: Task): boolean => OPEN_STATUSES.includes(task.status);

/** The last day a task covers: its end date, or its own date if it has no (later) end. */
export const lastDayOf = (task: Pick<Task, 'date' | 'endDate'>): string | null =>
  task.date === null ? task.endDate : task.endDate && task.endDate > task.date ? task.endDate : task.date;

/** Whether `day` falls within the days the task covers (from its date to its end date). */
export const coversDay = (task: Pick<Task, 'date' | 'endDate'>, day: string): boolean => {
  const last = lastDayOf(task);
  if (task.date === null) return last === day;
  return task.date <= day && day <= (last ?? task.date);
};

/** Open and ended before `today` (a task that spans days is late only after its last day). */
export const isOverdue = (task: Task, today: string): boolean => {
  const last = lastDayOf(task);
  return isOpen(task) && last !== null && last < today;
};

/** High first, then the sooner date, then the older task. Undated tasks come after dated ones. */
export function compareTasks(a: Task, b: Task): number {
  const byPriority = (a.priority ? PRIORITY_RANK[a.priority] : 3) - (b.priority ? PRIORITY_RANK[b.priority] : 3);
  if (byPriority) return byPriority;
  if (a.date !== b.date) {
    if (a.date === null) return 1;
    if (b.date === null) return -1;
    return a.date < b.date ? -1 : 1;
  }
  return a.no - b.no;
}

export const sortTasks = (tasks: readonly Task[]): Task[] => [...tasks].sort(compareTasks);

/** Soonest date first; a task with no date after the dated ones; then the usual order. */
const byDate = (a: Task, b: Task): number => {
  if (a.date !== b.date) {
    if (a.date === null) return 1;
    if (b.date === null) return -1;
    return a.date < b.date ? -1 : 1;
  }
  return compareTasks(a, b);
};

/** Most recently finished first (a task finished before finish times were kept falls back to when it was last changed). */
const byFinished = (a: Task, b: Task): number => (b.doneAt ?? b.updatedAt ?? '').localeCompare(a.doneAt ?? a.updatedAt ?? '') || compareTasks(a, b);

/**
 * The tasks of each status, in order, ready for the board's columns. To do goes by priority, then date. Doing and On hold go by date, so
 * what is due first is on top; Done by when it was finished, the latest on top — so a task moved into either lands where its
 * date puts it, not wherever its priority would.
 */
export function groupByStatus(tasks: readonly Task[]): Record<TaskStatus, Task[]> {
  const groups: Record<TaskStatus, Task[]> = { todo: [], doing: [], hold: [], done: [], dropped: [] };
  for (const task of sortTasks(tasks)) groups[task.status].push(task);
  groups.doing.sort(byDate);
  groups.hold.sort(byDate);
  groups.done.sort(byFinished);
  return groups;
}

/** A task nobody is on yet (or one set aside): starting a focus session on it says it is being worked on. */
export const becomesDoingOnFocus = (status: TaskStatus): boolean => status === 'todo' || status === 'hold';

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

export type DayFilter =
  | { kind: 'all' }
  /** Follows the real date: yesterday's "today" is not today's. */
  | { kind: 'today' }
  | { kind: 'day'; day: string }
  | { kind: 'overdue' }
  | { kind: 'undated' };

export interface TaskFilter {
  day: DayFilter;
  /** Statuses to keep; empty keeps all. */
  statuses?: readonly TaskStatus[];
  projectId?: string | 'none';
  assignee?: string;
  /** Keep only the tasks that are for this person (`OWNER_KEY` for Hamed, or a guest's uid). */
  forMe?: string;
  query?: string;
}

/** The tasks matching `filter`, `now` deciding what "today" is. */
export function filterTasks(tasks: readonly Task[], filter: TaskFilter, now: Date = new Date()): Task[] {
  const today = dayKey(now);
  const query = filter.query?.trim().toLowerCase();
  return tasks.filter((task) => {
    switch (filter.day.kind) {
      case 'today': if (!coversDay(task, today)) return false; break;
      case 'day': if (!coversDay(task, filter.day.day)) return false; break;
      case 'overdue': if (!isOverdue(task, today)) return false; break;
      case 'undated': if (task.date !== null) return false; break;
      case 'all': break;
    }
    if (filter.statuses?.length && !filter.statuses.includes(task.status)) return false;
    if (filter.projectId === 'none' ? task.projectIds.length > 0 : filter.projectId && !task.projectIds.includes(filter.projectId)) return false;
    if (filter.assignee && task.assignee !== filter.assignee) return false;
    if (filter.forMe && !isFor(task, filter.forMe)) return false;
    if (query && !task.title.toLowerCase().includes(query)) return false;
    return true;
  });
}

export const nextTaskNo = (tasks: readonly Task[]): number => tasks.reduce((max, t) => Math.max(max, t.no), 0) + 1;

/** A blank task for the editor, dated `day`. */
export function blankTask(no: number, day: string | null, now: Date = new Date()): Omit<Task, 'id'> {
  const at = now.toISOString();
  return {
    no, title: '', status: 'todo', priority: null, date: day, endDate: null, projectId: null, projectIds: [], assignee: null,
    assigneeUid: null, assigneeUids: [OWNER_KEY], createdByUid: null, viewerUids: [], tags: [], description: '', createdAt: at, updatedAt: at, doneAt: null, sprintId: null,
  };
}

export interface CalendarDay { key: string; inMonth: boolean }

/**
 * The weeks of a month for a calendar, Saturday first (the week here starts on Saturday), padded with the
 * neighbouring months' days so every week has seven. `month` is 0–11.
 */
export function monthGrid(year: number, month: number): CalendarDay[][] {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 1) % 7; // Sat = 0 … Fri = 6
  const start = new Date(year, month, 1 - lead);
  const weeks: CalendarDay[][] = [];
  const cursor = new Date(start);
  do {
    const week: CalendarDay[] = [];
    for (let i = 0; i < 7; i++) {
      week.push({ key: dayKey(cursor), inMonth: cursor.getMonth() === month });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(week);
  } while (cursor.getMonth() === month);
  return weeks;
}
