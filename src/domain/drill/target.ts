import { addDays, dayNumber } from '@/domain/drill/calendar';
import { seededRng } from '@/domain/drill/random';
import type { Tool } from '@/domain/drill/types';
import { OWNER_KEY } from '@/domain/work/sharing';
import type { Priority, Project, ProjectStatus, Task } from '@/domain/work/types';

/** What the day's tool is applied to: one of his tasks or projects, or one of the tool's own questions from life. */
export type ApplyTarget =
  | { kind: 'task'; id: string; title: string }
  | { kind: 'project'; id: string; name: string }
  | { kind: 'life'; prompt: string };

const RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

/** A task dated further back than this is an old leftover, not something he is on. */
const STALE_DAYS = 30;
/** Work in a project with one of these statuses isn't live, however its tasks are marked. */
const STOPPED: ReadonlySet<ProjectStatus> = new Set(['done', 'paused']);

/**
 * Hamed's own live tasks: unfinished, not in a finished or paused project, not dated more than a month back. The ones
 * under way first, then by priority, then the soonest.
 */
export function myOpenTasks(tasks: readonly Task[], projects: readonly Project[], day: string): Task[] {
  const stopped = new Set(projects.filter((p) => STOPPED.has(p.status)).map((p) => p.id));
  const since = addDays(day, -STALE_DAYS);
  const open = tasks.filter((t) =>
    (t.status === 'doing' || t.status === 'todo')
    && t.assigneeUids.includes(OWNER_KEY)
    && !t.projectIds.some((id) => stopped.has(id))
    && (t.endDate ?? t.date ?? day) >= since);
  return open.sort((a, b) =>
    Number(b.status === 'doing') - Number(a.status === 'doing')
    || (a.priority ? RANK[a.priority] : 3) - (b.priority ? RANK[b.priority] : 3)
    || (a.date ?? '9999').localeCompare(b.date ?? '9999'));
}

/** How many of the top tasks the day's pick is drawn from: the ones that matter now, not the whole backlog. */
const TOP = 8;

/**
 * The day's target. Two days in three it is a live task near the top of his list (or, with none, an active project); the third
 * day it is one of the tool's own questions from life, since a tool for decisions or people often fits life better than a
 * ticket. The same all day and on every device.
 */
export function applyTarget(tool: Tool, tasks: readonly Task[], projects: readonly Project[], day: string): ApplyTarget {
  const n = dayNumber(day);
  const r = seededRng(`${day}:apply`);
  const life: ApplyTarget = { kind: 'life', prompt: tool.apply[n % tool.apply.length] };
  if (n % 3 === 2) return life;
  const top = myOpenTasks(tasks, projects, day).slice(0, TOP);
  if (top.length) {
    const t = r.pick(top);
    return { kind: 'task', id: t.id, title: t.title };
  }
  const live = projects.filter((p) => p.status === 'active' || p.status === 'planning');
  if (live.length) {
    const p = r.pick(live);
    return { kind: 'project', id: p.id, name: p.name };
  }
  return life;
}
