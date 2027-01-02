import { locale } from '@/lib/lang';
import { addDays, coversDay, daysBetween, isOpen, lastDayOf, parseDayKey, dayKey } from '@/domain/work/tasks';
import type { Priority, Project, ProjectStatus, Task } from '@/domain/work/types';
import { tr } from '@/lib/i18n';

export const PROJECT_STATUSES: ReadonlyArray<{ value: ProjectStatus; label: string; hint: string }> = [
  { value: 'active', label: tr('In progress'), hint: tr('Being worked on now') },
  { value: 'planning', label: tr('Planning'), hint: tr('Not started yet — still being planned') },
  { value: 'maintenance', label: tr('Maintenance'), hint: tr('Delivered, and still looked after: fixes and updates') },
  { value: 'paused', label: tr('On hold'), hint: tr('Stopped for now, waiting on something') },
  { value: 'done', label: tr('Done'), hint: tr('Finished and closed') },
];

export const projectStatusHint = (status: ProjectStatus) => PROJECT_STATUSES.find((s) => s.value === status)?.hint ?? '';

export const projectStatusLabel = (status: ProjectStatus) => PROJECT_STATUSES.find((s) => s.value === status)?.label ?? status;

/** The projects whose status is one of `statuses`; none chosen keeps them all. */
export const filterProjectsByStatus = (projects: readonly Project[], statuses: readonly ProjectStatus[]): Project[] =>
  (statuses.length === 0 ? [...projects] : projects.filter((p) => statuses.includes(p.status)));

/** The projects being worked on: in progress, or looked after (maintenance). */
export const isWorkedOn = (project: Project): boolean => project.status === 'active' || project.status === 'maintenance';

/**
 * How much of a project is done, 0–1: finished tasks over all its tasks, leaving out the ones dropped.
 * A project with no tasks yet is at 0.
 */
export function progressOf(tasks: readonly Task[]): number {
  const counted = tasks.filter((t) => t.status !== 'dropped');
  if (counted.length === 0) return 0;
  return counted.filter((t) => t.status === 'done').length / counted.length;
}

export interface ProjectTaskCounts { total: number; done: number; open: number }

export function countTasks(tasks: readonly Task[]): ProjectTaskCounts {
  const counted = tasks.filter((t) => t.status !== 'dropped');
  const done = counted.filter((t) => t.status === 'done').length;
  return { total: counted.length, done, open: counted.length - done };
}

/**
 * A project a guest makes for themself: they alone are on it and run it (firestore.rules `guestMayAddProject` asks exactly
 * these fields). Hamed sees it with the rest, and can add people to it later.
 */
export function guestProject(
  maker: { uid: string; name: string },
  input: Partial<Pick<Project, 'status' | 'priority' | 'date' | 'endDate'>> & { name: string },
  at: string,
): Omit<Project, 'id'> {
  const { name, status = 'active', priority = null, date = null, endDate = null } = input;
  return {
    name, status, priority, date, endDate, lead: maker.name, createdByUid: maker.uid, memberUids: [maker.uid], adminUids: [maker.uid],
    guestsSeeAll: false, memberProfiles: { [maker.uid]: { name: maker.name, photoUrl: null } }, createdAt: at, updatedAt: at,
  };
}

/** Whose project it is, by name, when a guest other than `me` made it; null for `me`'s own and for Hamed's. */
export const madeByOther = (project: Pick<Project, 'createdByUid' | 'memberProfiles'>, me: string): string | null =>
  (project.createdByUid && project.createdByUid !== me ? project.memberProfiles[project.createdByUid]?.name ?? null : null);

/** The names of the projects a task is in that `nameOf` knows (a guest knows only the ones they are on), joined for display. */
export const projectLabel = (task: Pick<Task, 'projectIds'>, nameOf: (id: string) => string | null): string | null =>
  task.projectIds.map(nameOf).filter((n): n is string => !!n).join(' · ') || null;

/**
 * The projects `me` still has something to do in today: those with an open task of theirs whose days include `today`.
 * A project leaves the set when its last one is finished (or dropped), and the set empties when the day turns.
 */
export function projectsDueToday(tasks: readonly Task[], me: string, today: string): Set<string> {
  return new Set(tasks.filter((t) => isOpen(t) && t.assigneeUids.includes(me) && coversDay(t, today)).flatMap((t) => t.projectIds));
}

/** Tasks grouped by their project's id (tasks with no project are left out). */
export function tasksByProject(tasks: readonly Task[]): Map<string, Task[]> {
  const map = new Map<string, Task[]>();
  for (const task of tasks) {
    for (const projectId of task.projectIds) {
      const list = map.get(projectId);
      if (list) list.push(task); else map.set(projectId, [task]);
    }
  }
  return map;
}

const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

/** Newest first, with the more important ahead among the same days. */
export function compareProjects(a: Project, b: Project): number {
  if (a.date !== b.date) {
    if (a.date === null) return 1;
    if (b.date === null) return -1;
    return a.date < b.date ? 1 : -1;
  }
  return (a.priority ? PRIORITY_RANK[a.priority] : 3) - (b.priority ? PRIORITY_RANK[b.priority] : 3);
}

export type ProjectGroupKey = 'status' | 'client';

/** The projects in labelled groups, for the table (by status) and the cards (by client). Empty groups are dropped. */
export function groupProjects(
  projects: readonly Project[],
  by: ProjectGroupKey,
  clientOf: (projectId: string) => string | null,
): Array<{ key: string; label: string; projects: Project[] }> {
  const groups = new Map<string, Project[]>();
  for (const project of [...projects].sort(compareProjects)) {
    const key = by === 'status' ? project.status : clientOf(project.id) ?? '';
    const list = groups.get(key);
    if (list) list.push(project); else groups.set(key, [project]);
  }
  const order = PROJECT_STATUSES.map((s) => s.value as string);
  return [...groups.entries()]
    .sort(([a], [b]) => (by === 'status' ? order.indexOf(a) - order.indexOf(b) : a === '' ? 1 : b === '' ? -1 : a.localeCompare(b)))
    .map(([key, list]) => ({
      key,
      label: by === 'status' ? projectStatusLabel(key as ProjectStatus) : key || tr('No client'),
      projects: list,
    }));
}

export interface DaySpan { from: string; to: string }

/** A project shown for at least this long on the timeline, so a single-day project is still a bar. */
const MIN_SPAN_DAYS = 7;

/**
 * The days a project covers on the timeline: from its own date (or its first task's) to its last task, and up to
 * today while it is being worked on.
 */
export function projectSpan(project: Project, tasks: readonly Task[], today: string): DaySpan {
  const dated = tasks.map((t) => t.date).filter((d): d is string => d !== null).sort();
  const ends = [...tasks.map((t) => lastDayOf(t)), project.endDate].filter((d): d is string => d !== null).sort();
  const from = project.date ?? dated[0] ?? today;
  let to = ends.length ? ends[ends.length - 1] : from;
  // A project with an end date of its own is shown to that day; otherwise a live one is shown up to today.
  if (!project.endDate && isWorkedOn(project) && to < today) to = today;
  if (to < from) to = from;
  if (daysBetween(from, to) < MIN_SPAN_DAYS) to = addDays(from, MIN_SPAN_DAYS);
  return { from, to };
}

/** The first of each month from `from`'s month to `to`'s, with how many days in from the start — for the timeline's header. */
/**
 * The month labels of a timeline that fit: a label is drawn at its month's start (or at the left edge, for a month that began
 * before the chart), and one that would sit closer than `minGapDays` to the label before it is left out, so labels never print
 * on top of each other. A first month that is only a sliver gives way to the next one.
 */
export function spreadMonthLabels<T extends { offset: number }>(months: readonly T[], minGapDays: number): T[] {
  const at = (m: T) => Math.max(0, m.offset);
  const list = months.length > 1 && at(months[1]) - at(months[0]) < minGapDays ? months.slice(1) : months;
  const kept: T[] = [];
  for (const m of list) {
    if (kept.length === 0 || at(m) - at(kept[kept.length - 1]) >= minGapDays) kept.push(m);
  }
  return kept;
}

export function monthStarts(from: string, to: string): Array<{ key: string; label: string; offset: number }> {
  const start = parseDayKey(from);
  const end = parseDayKey(to);
  const out: Array<{ key: string; label: string; offset: number }> = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  while (cursor <= end) {
    const key = dayKey(cursor);
    out.push({
      key,
      label: cursor.toLocaleDateString(locale(), { month: 'short', ...(cursor.getMonth() === 0 || out.length === 0 ? { year: '2-digit' } : {}) }),
      offset: daysBetween(from, key),
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return out;
}
