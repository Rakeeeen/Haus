// Claude's writes to tasks: every field the app has, the block, comments, and deleting (which can be brought back).
import { viewersOf } from '@/domain/work/sharing';
import { blankTask, moveToStatus, nextTaskNo } from '@/domain/work/taskRecord';
import { taskEvent } from '../jobs.js';
import { setBlock } from './blocks.js';
import { PRIORITIES, STATUSES, bad, byId, changeValue, dayString, line, newId, ok, peopleFor, projectFor } from './common.js';
import { discard } from './trash.js';

/** The plain fields of a task a request may set, checked; null when one of them is not acceptable. */
function plainFields(input) {
  const fields = {};
  if (input.title !== undefined) fields.title = line(input.title);
  if (input.description !== undefined) fields.description = line(input.description, 5000);
  if (input.priority !== undefined) fields.priority = PRIORITIES.includes(input.priority) ? input.priority : null;
  if (input.date !== undefined) fields.date = dayString(input.date);
  if (input.endDate !== undefined) fields.endDate = dayString(input.endDate);
  return Object.values(fields).includes(null) ? null : fields;
}

/** Its projects, sprint and people, and who may see it as a result (as the app works it out). Or `{ error }`. */
async function links(store, input, task) {
  const patch = {};
  if (input.project !== undefined || input.projects !== undefined) {
    const names = input.projects ?? (input.project ? [input.project] : []);
    const found = await Promise.all(names.map((name) => projectFor(store, name)));
    if (found.includes(null)) return { error: 'There is no such project' };
    Object.assign(patch, { projectIds: found.map((p) => p.id), projectId: found[0]?.id ?? null });
  }
  if (input.sprint !== undefined) {
    const sprint = input.sprint ? await byId(store, 'work_sprints', input.sprint) : null;
    if (input.sprint && !sprint) return { error: 'Give the id of a sprint that exists' };
    patch.sprintId = sprint?.id ?? null;
  }
  if (input.people !== undefined) {
    const people = await peopleFor(store, input.people);
    if (!people?.length) return { error: 'Name people who are guests of his, or him' };
    const first = people[0];
    Object.assign(patch, { assigneeUids: people.map((p) => p.uid), assigneeUid: first.uid === 'owner' ? null : first.uid, assignee: first.name ?? null });
  }
  if (patch.projectIds || patch.assigneeUids) {
    const projects = await store.list('work_projects');
    const next = { assigneeUids: ['owner'], createdByUid: null, projectIds: [], ...task, ...patch };
    patch.viewerUids = viewersOf(next, projects.filter((p) => next.projectIds.includes(p.id)));
  }
  return { patch };
}

/**
 * The next task number, taken in turn: tasks asked for at the same moment must not share one. The app numbers its own from
 * the tasks it has, so the count starts from whichever is higher.
 */
async function takeNumber(store, now) {
  const tasks = await store.list('work_tasks');
  const highest = nextTaskNo(tasks.map((t) => ({ no: t.no ?? 0 }))) - 1;
  let taken = 0;
  const written = await changeValue(store, 'claude_task_no', (last) => { taken = Math.max(highest, last ?? 0) + 1; return taken; }, now.toISOString());
  return written ? taken : highest + 1;
}

/** Slack hears of it as of a change he made in the app (SPEC 15.6). A message that can't go never undoes the write. */
async function tellSlack(deps, taskId, before) {
  try {
    return (await taskEvent(deps, { uid: deps.ownerUid }, { taskId, before })).sent;
  } catch (error) {
    console.warn(`Slack was not told: ${error.message}`);
    return 0;
  }
}

export async function taskAdd(deps, input, now, today) {
  const { store } = deps;
  const fields = plainFields(input);
  if (!fields?.title) return bad('A task needs a title; dates are YYYY-MM-DD, priority low, medium or high');
  const id = newId();
  const blank = blankTask(await takeNumber(store, now), today, now);
  const { patch, error } = await links(store, input, blank);
  if (error) return bad(error);
  const task = { ...blank, ...fields, ...patch };
  await store.set(`work_tasks/${id}`, task);
  const block = input.block ? await setBlock(store, { id, block: input.block }, now) : null;
  const slackMessages = await tellSlack(deps, id, null);
  return ok({ id, no: task.no, title: task.title, date: task.date, ...(block ? { block: block.body } : {}), slackMessages });
}

export async function taskUpdate(deps, input, now) {
  const { store } = deps;
  const fields = plainFields(input);
  const task = await byId(store, 'work_tasks', input.id);
  if (!task || !fields) return bad('Give the id of a task that exists, and fields that are valid');
  if (input.status !== undefined && !STATUSES.includes(input.status)) return bad(`status is one of: ${STATUSES.join(', ')}`);
  const { patch: linked, error } = await links(store, input, task);
  if (error) return bad(error);
  const patch = { ...fields, ...linked, ...(input.status ? moveToStatus(task, input.status, now) : {}), updatedAt: now.toISOString(), updatedByUid: null };
  await store.merge(`work_tasks/${task.id}`, patch);
  const slackMessages = await tellSlack(deps, task.id, task);
  return ok({ id: task.id, changed: Object.keys(patch).filter((k) => k !== 'updatedByUid'), slackMessages });
}

export async function taskDelete(store, input, now) {
  const task = await byId(store, 'work_tasks', input.id);
  if (!task) return bad('Give the id of a task that exists');
  const { id, ...fields } = task;
  const comments = await store.list(`work_tasks/${id}/comments`);
  const docs = [{ path: `work_tasks/${id}`, fields }, ...comments.map(({ id: c, ...rest }) => ({ path: `work_tasks/${id}/comments/${c}`, fields: rest }))];
  return ok({ deleted: task.title, restore: await discard(store, { kind: 'task', name: task.title }, { docs }, now) });
}

export async function taskComment(store, input, now) {
  const task = await byId(store, 'work_tasks', input.id);
  const text = line(input.text, 5000);
  if (!task || !text) return bad('Give the id of a task that exists, and the comment');
  await store.set(`work_tasks/${task.id}/comments/${newId()}`, { author: 'حامد', text, at: now.toISOString() });
  return ok({ id: task.id });
}
