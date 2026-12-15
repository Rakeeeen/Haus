import { addDays, dayKey, daysBetween, isOpen } from '@/domain/work/tasks';
import { isInProject } from '@/domain/work/sharing';
import type { Project, Sprint, SprintResult, Task } from '@/domain/work/types';
import { durationLabel, type TaskTime } from '@/domain/focus/taskTime';
import { arabicCount, DAY, TASK } from '@/domain/arabicCount';
import { byLang, tr } from '@/lib/i18n';

/** A sprint is a week unless chosen otherwise. */
export const SPRINT_DAYS = 7;
/** How many finished sprints the planning average looks back over. */
const AVERAGE_OVER = 3;

export const sprintEndFor = (start: string, days: number = SPRINT_DAYS): string => addDays(start, days - 1);

/** What a sprint is called: its name, or its number. */
export const sprintTitle = (sprint: Pick<Sprint, 'name' | 'no'>): string => sprint.name || tr('Sprint {n}', { n: sprint.no });

export function normalizeSprint(raw: Partial<Sprint> & { id: string }): Sprint {
  return {
    projectId: '', no: 0, name: '', goal: '', start: '', end: '', status: 'planned', learned: '', result: null, viewerUids: [],
    createdAt: '', updatedAt: '', closedAt: null,
    ...raw,
  };
}

export const sprintsOfProject = (sprints: readonly Sprint[], projectId: string): Sprint[] => sprints.filter((s) => s.projectId === projectId);

export const nextSprintNo = (sprints: readonly Sprint[], projectId: string): number =>
  sprintsOfProject(sprints, projectId).reduce((max, s) => Math.max(max, s.no), 0) + 1;

export const activeSprint = (sprints: readonly Sprint[], projectId: string): Sprint | null =>
  sprintsOfProject(sprints, projectId).find((s) => s.status === 'active') ?? null;

/** One sprint of a project runs at a time. */
export const canStart = (sprint: Sprint, sprints: readonly Sprint[]): boolean =>
  sprint.status === 'planned' && !activeSprint(sprints, sprint.projectId);

const RANK = { active: 0, planned: 1, done: 2 } as const;

/** The running ones first, then what is planned (soonest first), then the finished ones (latest first). */
export const sortSprints = (sprints: readonly Sprint[]): Sprint[] => [...sprints].sort((a, b) =>
  RANK[a.status] - RANK[b.status] || (a.status === 'done' ? b.no - a.no : a.no - b.no) || a.projectId.localeCompare(b.projectId));

/** A task's sprint: the one it names, as long as the task is still in that sprint's project. */
export function sprintOfTask(task: Task, sprints: readonly Sprint[]): Sprint | null {
  if (!task.sprintId) return null;
  const sprint = sprints.find((s) => s.id === task.sprintId);
  return sprint && isInProject(task, sprint.projectId) ? sprint : null;
}

export const tasksOfSprint = (tasks: readonly Task[], sprint: Sprint): Task[] =>
  tasks.filter((t) => t.sprintId === sprint.id && isInProject(t, sprint.projectId));

/** The project's open tasks that are in no sprint still to be finished — what can be added to one. */
export function backlogOf(tasks: readonly Task[], projectId: string, sprints: readonly Sprint[]): Task[] {
  const unfinished = new Set(sprintsOfProject(sprints, projectId).filter((s) => s.status !== 'done').map((s) => s.id));
  return tasks.filter((t) => isInProject(t, projectId) && isOpen(t) && !(t.sprintId && unfinished.has(t.sprintId)));
}

/** Finished over all; a dropped task counts for neither. */
export function sprintProgress(sprint: Sprint, tasks: readonly Task[]): { done: number; total: number } {
  const mine = tasksOfSprint(tasks, sprint).filter((t) => t.status !== 'dropped');
  return { done: mine.filter((t) => t.status === 'done').length, total: mine.length };
}

/** Focus spent on the sprint's tasks on the sprint's days. Time saved before days were kept is not counted. */
export function sprintMinutes(sprint: Sprint, tasks: readonly Task[], time: TaskTime): number {
  return tasksOfSprint(tasks, sprint).reduce((sum, task) => sum + Object.entries(time[task.id]?.days ?? {})
    .reduce((n, [day, minutes]) => (day >= sprint.start && day <= sprint.end ? n + minutes : n), 0), 0);
}

/** Days left counting today: 1 on the last day, 0 or less once it is over. */
export const daysLeft = (sprint: Sprint, now: Date = new Date()): number => daysBetween(dayKey(now), sprint.end) + 1;

/** How the days of a running sprint read. */
export function daysLeftLabel(sprint: Sprint, now: Date = new Date()): string {
  const left = daysLeft(sprint, now);
  if (left === 1) return tr('Last day');
  const n = left > 0 ? left : 1 - left;
  const days = `${n} ${n === 1 ? 'day' : 'days'}`;
  return left > 0 ? byLang(`${days} left`, `فاضل ${arabicCount(n, DAY)}`) : byLang(`${days} over`, `عدّى ميعاده بـ${arabicCount(n, DAY)}`);
}

/** "2 of 5 tasks done". */
export const progressLabel = ({ done, total }: { done: number; total: number }): string =>
  byLang(`${done} of ${total} ${total === 1 ? 'task' : 'tasks'} done`, `خلص ${done} من ${arabicCount(total, TASK)}`);

/** What the last finished sprints of a project managed on average, for planning the next one. */
export function averageLabel({ count, done, minutes }: { count: number; done: number; minutes: number }): string {
  const time = durationLabel(minutes);
  return byLang(
    `Last ${count === 1 ? 'sprint' : `${count} sprints on average`}: ${done} ${done === 1 ? 'task' : 'tasks'} · ${time}`,
    `${count === 1 ? 'السبرنت اللي فات' : `متوسط آخر ${count} سبرنتات`}: ${arabicCount(done, TASK)} · ${time}`,
  );
}

export const SPRINT_STATUS_LABEL: Record<Sprint['status'], string> = { planned: tr('Planned'), active: tr('Running'), done: tr('Done') };

/** What the last finished sprints of a project managed on average, for planning the next one. */
export function recentAverage(sprints: readonly Sprint[], projectId: string): { count: number; done: number; minutes: number } | null {
  const results = sprintsOfProject(sprints, projectId)
    .filter((s) => s.status === 'done' && s.result)
    .sort((a, b) => b.no - a.no)
    .slice(0, AVERAGE_OVER)
    .map((s) => s.result as SprintResult);
  if (!results.length) return null;
  const mean = (pick: (r: SprintResult) => number) => results.reduce((sum, r) => sum + pick(r), 0) / results.length;
  return { count: results.length, done: Math.round(mean((r) => r.done) * 10) / 10, minutes: Math.round(mean((r) => r.minutes)) };
}

/** Which tasks a list is narrowed to: every one, those of the running sprints, those in none, or one sprint's. */
export type SprintChoice = 'all' | 'active' | 'none' | (string & {});

export function matchesSprint(task: Task, choice: SprintChoice, sprints: readonly Sprint[]): boolean {
  if (choice === 'all') return true;
  const sprint = sprintOfTask(task, sprints);
  if (choice === 'none') return !sprint;
  if (choice === 'active') return sprint?.status === 'active';
  return sprint?.id === choice;
}

export type SprintFields = Pick<Sprint, 'name' | 'goal' | 'start' | 'end'>;

/** A new planned sprint of a project, seen by the project's members. */
export function newSprint(project: Project, sprints: readonly Sprint[], fields: SprintFields, now: Date = new Date()): Omit<Sprint, 'id'> {
  const at = now.toISOString();
  return {
    ...fields, projectId: project.id, no: nextSprintNo(sprints, project.id), status: 'planned', learned: '', result: null,
    viewerUids: project.memberUids, createdAt: at, updatedAt: at, closedAt: null,
  };
}

/** The planned sprint that follows `sprint`, when one has been made. */
export const followingSprint = (sprint: Sprint, sprints: readonly Sprint[]): Sprint | null =>
  sprintsOfProject(sprints, sprint.projectId)
    .filter((s) => s.id !== sprint.id && s.status === 'planned')
    .sort((a, b) => a.no - b.no)[0] ?? null;

/** The dates of the sprint made to take what is left: the same length, starting the day after (never in the past). */
export function followingDates(sprint: Sprint, now: Date = new Date()): { start: string; end: string } {
  const after = addDays(sprint.end, 1);
  const today = dayKey(now);
  const start = after > today ? after : today;
  return { start, end: sprintEndFor(start, daysBetween(sprint.start, sprint.end) + 1) };
}

/**
 * Who reads each sprint of a project, brought up to date with its members: the sprints whose list differs, with the new one.
 */
export function staleSprintViewers(sprints: readonly Sprint[], project: Pick<Project, 'id' | 'memberUids'>): { id: string; viewerUids: string[] }[] {
  const wanted = [...project.memberUids].sort().join();
  return sprintsOfProject(sprints, project.id)
    .filter((s) => [...s.viewerUids].sort().join() !== wanted)
    .map((s) => ({ id: s.id, viewerUids: project.memberUids }));
}
