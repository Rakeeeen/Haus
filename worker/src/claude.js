// What else Claude may write for Hamed (his food and fasting are food.js): tasks, projects, notes and pages, water and
// body figures. Everything here is named; there is no way to money, to who may see something, or to deleting. Each is
// written the way the app writes it, by the app's own rules, and stamped so every device sees it.
import rules from '@/constants/dayRules.json';
import { setDayWater, waterHistoryKey } from '@/domain/dailyHistory';
import { isFriday } from '@/domain/day';
import { byDate } from '@/domain/health/byDate';
import { addToDay, WATER_GOAL_KEY, waterGoalOf } from '@/domain/water';
import { dayTally, waterPhase } from '@/domain/waterDay';
import { viewersOfNote } from '@/domain/work/sharing';
import { blankTask, moveToStatus, nextTaskNo } from '@/domain/work/taskRecord';
import { cairoDay, cairoWall } from './taskRules.js';

const STATUSES = ['todo', 'doing', 'hold', 'done', 'dropped'];
const PRIORITIES = ['low', 'medium', 'high'];
const PROJECT_STATUSES = ['active', 'planning', 'maintenance', 'paused', 'done'];
/** A write that found the value changed under it is tried again from the new one. */
const TRIES = 4;

const ok = (body) => ({ status: 200, body });
const bad = (error) => ({ status: 400, body: { error } });
const newId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 20);
const line = (value, most = 300) => (typeof value === 'string' && value.trim() && value.trim().length <= most ? value.trim() : null);
const dayString = (value) => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null);

/** The fields of a task a request may set, checked; null when one of them is not acceptable. */
function taskFields(input) {
  const fields = {};
  if (input.title !== undefined) fields.title = line(input.title);
  if (input.description !== undefined) fields.description = line(input.description, 5000);
  if (input.priority !== undefined) fields.priority = PRIORITIES.includes(input.priority) ? input.priority : null;
  if (input.date !== undefined) fields.date = dayString(input.date);
  if (input.endDate !== undefined) fields.endDate = dayString(input.endDate);
  return Object.values(fields).includes(null) ? null : fields;
}

/** A project by its id or its name. */
async function projectFor(store, wanted) {
  const projects = await store.list('work_projects');
  const name = String(wanted).trim().toLowerCase();
  return projects.find((p) => p.id === wanted) ?? projects.find((p) => String(p.name).trim().toLowerCase() === name) ?? null;
}

async function taskAdd(store, input, now, today) {
  const fields = taskFields(input);
  if (!fields?.title) return bad('A task needs a title; dates are YYYY-MM-DD, priority low, medium or high');
  const project = input.project ? await projectFor(store, input.project) : null;
  if (input.project && !project) return bad('There is no such project');
  const tasks = await store.list('work_tasks');
  const id = newId();
  const task = {
    ...blankTask(nextTaskNo(tasks.map((t) => ({ no: t.no ?? 0 }))), today, now), ...fields,
    ...(project ? { projectId: project.id, projectIds: [project.id], viewerUids: project.guestsSeeAll ? [...(project.memberUids ?? [])] : [] } : {}),
  };
  await store.set(`work_tasks/${id}`, task);
  return ok({ id, no: task.no, title: task.title, date: task.date });
}

async function taskUpdate(store, input, now) {
  const fields = taskFields(input);
  const path = `work_tasks/${input.id}`;
  const task = /^[\w-]{1,64}$/.test(String(input.id)) ? await store.get(path) : null;
  if (!task || !fields) return bad('Give the id of a task that exists, and fields that are valid');
  if (input.status !== undefined && !STATUSES.includes(input.status)) return bad(`status is one of: ${STATUSES.join(', ')}`);
  const patch = { ...fields, ...(input.status ? moveToStatus(task, input.status, now) : {}), updatedAt: now.toISOString(), updatedByUid: null };
  await store.merge(path, patch);
  return ok({ id: input.id, changed: Object.keys(patch).filter((k) => k !== 'updatedByUid') });
}

async function projectAdd(store, input, now) {
  const name = line(input.name, 120);
  if (!name) return bad('A project needs a name');
  if (await projectFor(store, name)) return bad('There is a project by that name already');
  const id = newId();
  const at = now.toISOString();
  await store.set(`work_projects/${id}`, {
    name, status: PROJECT_STATUSES.includes(input.status) ? input.status : 'active', priority: null, lead: null, date: null, endDate: null,
    memberUids: [], guestsSeeAll: false, adminUids: [], memberProfiles: {}, createdAt: at, updatedAt: at,
  });
  return ok({ id, name });
}

async function projectUpdate(store, input, now) {
  const project = await projectFor(store, input.id ?? input.name);
  if (!project) return bad('There is no such project');
  const patch = { updatedAt: now.toISOString() };
  if (input.status !== undefined) { if (!PROJECT_STATUSES.includes(input.status)) return bad(`status is one of: ${PROJECT_STATUSES.join(', ')}`); patch.status = input.status; }
  if (input.date !== undefined) patch.date = dayString(input.date);
  if (input.endDate !== undefined) patch.endDate = dayString(input.endDate);
  await store.merge(`work_projects/${project.id}`, patch);
  return ok({ id: project.id, name: project.name, changed: Object.keys(patch) });
}

/** A note, or with `page` one of his pages. */
async function noteAdd(store, input, now) {
  const text = line(input.text, 100_000);
  const title = input.title === undefined ? '' : line(input.title);
  if (!text || title === null) return bad('Give the text (and a title if it has one)');
  const project = input.project ? await projectFor(store, input.project) : null;
  if (input.project && !project) return bad('There is no such project');
  const id = newId();
  const at = now.toISOString();
  const viewerUids = viewersOfNote(project?.id ?? null, undefined, project ? [{ id: project.id, memberUids: project.memberUids ?? [] }] : []);
  await store.set(`work_notes/${id}`, {
    title, markdown: text, projectId: project?.id ?? null, viewerUids, editorUids: [], createdAt: at, updatedAt: at,
    ...(input.page ? { kind: 'page', icon: '', parentId: null } : {}),
  });
  return ok({ id, kind: input.page ? 'page' : 'note' });
}

/** Text added under what a note or page holds; nothing already there is changed. */
async function noteAppend(store, input, now) {
  const text = line(input.text, 100_000);
  const path = `work_notes/${input.id}`;
  const note = /^[\w-]{1,64}$/.test(String(input.id)) ? await store.get(path) : null;
  if (!note || !text) return bad('Give the id of a note or page that exists, and the text');
  const markdown = note.markdown ? `${note.markdown.replace(/\s+$/, '')}\n\n${text}` : text;
  await store.merge(path, { markdown, updatedAt: now.toISOString() });
  return ok({ id: input.id });
}

/** Glasses added or taken back, on the day they belong to, the way the Water page counts them. */
async function water(deps, input, now, wall) {
  const by = input.glasses;
  if (!Number.isInteger(by) || by === 0 || Math.abs(by) > 30) return bad('glasses is a whole number: how many to add, or a negative number to take back');
  const keys = ['hydration_glasses', 'hydration_history', 'daily_history', 'water_fasting', 'system_last_reset_date', 'friday_opt_in', WATER_GOAL_KEY];
  const times = await deps.prayer(cairoDay(now));
  for (let attempt = 1; ; attempt += 1) {
    const docs = await Promise.all(keys.map((key) => deps.store.getAt(`dashboard/${key}`)));
    const [glasses = 0, history = {}, daily = {}, fasting = {}, closed = '', optIns = {}, savedGoal] = docs.map((doc) => doc.fields?.value);
    if (isFriday(wall) && !optIns[wall.toDateString()]) return bad('Friday is not counted unless he includes it on the Water page');
    const phase = waterPhase('owner', times, fasting, wall);
    if (!phase.open && !phase.late) return bad('Water is closed now (he is fasting): it opens at Maghrib');
    const goal = waterGoalOf(savedGoal);
    // A late glass goes to the closed day's history once that day has been filed; until then to the live count.
    const toHistory = phase.late && closed === phase.dayKey;
    const held = toHistory ? history[phase.dayKey] ?? 0 : glasses;
    const before = dayTally({ glasses, history }, phase);
    const after = Math.max(0, Math.min(goal, before + by));
    const next = Math.max(0, held + (after - before));
    const writes = [
      toHistory ? ['hydration_history', addToDay(history, phase.dayKey, next - held)] : ['hydration_glasses', next],
      ['daily_history', setDayWater(daily, waterHistoryKey(phase.dayKey), next)],
    ].map(([key, value]) => ({ path: `dashboard/${key}`, fields: { value, updatedAt: now.toISOString() }, updateTime: docs[keys.indexOf(key)].updateTime }));
    if (await deps.store.commit(writes)) return ok({ day: phase.dayKey, glasses: after, goal });
    if (attempt === TRIES) return bad('The count kept changing while being written: try again');
  }
}

/** A weighing or a waist, one to a date. */
async function body(store, key, figure, input, now, today) {
  const value = input[figure];
  const date = input.date === undefined ? today : dayString(input.date);
  if (typeof value !== 'number' || value < 30 || value > 300 || !date) return bad(`${figure} is a number; date is YYYY-MM-DD`);
  const path = `dashboard/${key}`;
  for (let attempt = 1; ; attempt += 1) {
    const { fields, updateTime } = await store.getAt(path);
    const next = byDate(fields?.value ?? [], { date, [figure]: value });
    if (await store.commit([{ path, fields: { value: next, updatedAt: now.toISOString() }, updateTime }])) return ok({ date, [figure]: value });
    if (attempt === TRIES) return bad('It kept changing while being written: try again');
  }
}

export async function claudeRequest(deps, input, now = new Date()) {
  const { store } = deps;
  const wall = cairoWall(now);
  const today = cairoDay(now);
  const actions = {
    task_add: () => taskAdd(store, input, now, today),
    task_update: () => taskUpdate(store, input, now),
    project_add: () => projectAdd(store, input, now),
    project_update: () => projectUpdate(store, input, now),
    note_add: () => noteAdd(store, input, now),
    note_append: () => noteAppend(store, input, now),
    water: () => water(deps, input, now, wall),
    weight: () => body(store, 'health_weights', 'kg', input, now, today),
    waist: () => body(store, 'health_waist', 'cm', input, now, today),
  };
  return Object.hasOwn(actions, input?.action) ? actions[input.action]() : bad('Unknown action');
}
