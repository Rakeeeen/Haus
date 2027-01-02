// Claude's writes to sprints, by the app's own rules (domain/work/sprints).
import { mergeTaskTime } from '@/domain/focus/everyone';
import { canStart, followingDates, followingSprint, newSprint, sprintMinutes, sprintProgress, tasksOfSprint } from '@/domain/work/sprints';
import { normalizeTask } from '@/domain/work/sharing';
import { isOpen } from '@/domain/work/tasks';
import { bad, byId, dayString, line, newId, ok, projectFor } from './common.js';
import { discard } from './trash.js';

export async function sprintAdd(store, input, now) {
  const project = await projectFor(store, input.project);
  const start = dayString(input.start);
  const end = dayString(input.end);
  if (!project || !start || !end || end < start) return bad('A sprint needs a project and its first and last day (YYYY-MM-DD)');
  const id = newId();
  const sprint = newSprint(project, await store.list('work_sprints'), { name: line(input.name, 120) ?? '', goal: line(input.goal, 500) ?? '', start, end }, now);
  await store.set(`work_sprints/${id}`, sprint);
  return ok({ id, no: sprint.no });
}

/** Its name, goal or days; `start: true` starts it. */
export async function sprintUpdate(store, input, now) {
  const sprint = await byId(store, 'work_sprints', input.id);
  if (!sprint) return bad('Give the id of a sprint that exists');
  const patch = {};
  if (input.name !== undefined) patch.name = line(input.name, 120) ?? '';
  if (input.goal !== undefined) patch.goal = line(input.goal, 500) ?? '';
  if (input.from !== undefined) patch.start = dayString(input.from) ?? sprint.start;
  if (input.to !== undefined) patch.end = dayString(input.to) ?? sprint.end;
  if (input.start === true) {
    if (!canStart(sprint, await store.list('work_sprints'))) return bad('It can’t be started: another sprint of the project is running, or it has ended');
    patch.status = 'active';
  }
  await store.merge(`work_sprints/${sprint.id}`, { ...patch, updatedAt: now.toISOString() });
  return ok({ id: sprint.id, changed: Object.keys(patch) });
}

/** The focus spent on tasks by Hamed and by every guest, added up (the app counts a sprint the same way). */
async function everyonesTime(store) {
  const guests = await store.list('guest_profiles');
  const all = await Promise.all(['dashboard/focus_task_time', ...guests.map((g) => `users/${g.id}/data/focus_task_time`)].map((path) => store.get(path)));
  return mergeTaskTime(all.map((doc) => doc?.value ?? {}));
}

/** Closes it: what is still open goes to the next sprint (made if there is none) or back to the backlog. */
export async function sprintClose(store, input, now) {
  const sprint = await byId(store, 'work_sprints', input.id);
  if (!sprint || sprint.status === 'done') return bad('Give the id of a sprint that is not closed');
  const [sprints, tasks, time, project] = await Promise.all([
    store.list('work_sprints'), store.list('work_tasks'), everyonesTime(store), byId(store, 'work_projects', sprint.projectId),
  ]);
  const all = tasks.map(normalizeTask);
  const open = tasksOfSprint(all, sprint).filter(isOpen);
  let target = null;
  if (input.carry === 'next' && open.length && project) {
    target = followingSprint(sprint, sprints)?.id ?? null;
    if (!target) {
      target = newId();
      await store.set(`work_sprints/${target}`, newSprint(project, sprints, { name: '', goal: '', ...followingDates(sprint, now) }, now));
    }
  }
  const at = now.toISOString();
  const result = { ...sprintProgress(sprint, all), minutes: sprintMinutes(sprint, all, time) };
  await store.merge(`work_sprints/${sprint.id}`, { status: 'done', learned: line(input.learned, 2000) ?? '', result, closedAt: at, updatedAt: at });
  for (const task of open) await store.merge(`work_tasks/${task.id}`, { sprintId: target, updatedAt: at, updatedByUid: null });
  return ok({ id: sprint.id, ...result, moved: open.length, to: target ?? 'backlog' });
}

export async function sprintDelete(store, input, now) {
  const sprint = await byId(store, 'work_sprints', input.id);
  if (!sprint) return bad('Give the id of a sprint that exists');
  const inIt = (await store.list('work_tasks')).filter((t) => t.sprintId === sprint.id);
  const { id, ...fields } = sprint;
  const restoreId = await discard(store, { kind: 'sprint', name: sprint.name || String(sprint.no) }, { docs: [{ path: `work_sprints/${id}`, fields }], changed: inIt.map(({ id: taskId, ...t }) => ({ path: `work_tasks/${taskId}`, fields: t })) }, now);
  for (const task of inIt) await store.merge(`work_tasks/${task.id}`, { sprintId: null, updatedAt: now.toISOString(), updatedByUid: null });
  return ok({ deleted: sprint.name || sprint.no, restore: restoreId });
}
