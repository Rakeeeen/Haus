// Claude's writes to projects: their fields, who is on them, and deleting one with what is its own (as the app does).
import { staleNoteViewers, normalizeNote } from '@/domain/work/notes';
import { splitTasks } from '@/domain/work/projectRemoval';
import { isInProject, staleViewers, viewersOf, normalizeTask } from '@/domain/work/sharing';
import { staleSprintViewers } from '@/domain/work/sprints';
import { PRIORITIES, PROJECT_STATUSES, bad, dayString, line, newId, ok, peopleFor, projectFor } from './common.js';
import { discard } from './trash.js';

/** The plain fields a request sets; null when one is not acceptable. */
function plainFields(input) {
  const fields = {};
  if (input.newName !== undefined) fields.name = line(input.newName, 120);
  if (input.status !== undefined) fields.status = PROJECT_STATUSES.includes(input.status) ? input.status : null;
  if (input.priority !== undefined) fields.priority = PRIORITIES.includes(input.priority) ? input.priority : null;
  if (input.lead !== undefined) fields.lead = line(input.lead, 120);
  if (input.date !== undefined) fields.date = dayString(input.date);
  if (input.endDate !== undefined) fields.endDate = dayString(input.endDate);
  return Object.values(fields).includes(null) ? null : fields;
}

/** Who the project is for is kept apart, locked to him. */
async function setClient(store, id, client, now) {
  const value = line(client, 120);
  if (value) return store.set(`work_projects_private/${id}`, { client: value, updatedAt: now.toISOString() });
  await store.remove(`work_projects_private/${id}`);
  return store.set(`work_projects_private_deleted/${id}`, { at: now.toISOString() });
}

export async function projectAdd(store, input, now) {
  const name = line(input.name, 120);
  if (!name) return bad('A project needs a name');
  if (await projectFor(store, name)) return bad('There is a project by that name already');
  const fields = plainFields({ ...input, newName: undefined });
  if (!fields) return bad('One of the fields is not acceptable');
  const id = newId();
  const at = now.toISOString();
  await store.set(`work_projects/${id}`, {
    status: 'active', priority: null, lead: null, date: null, endDate: null,
    memberUids: [], guestsSeeAll: false, adminUids: [], memberProfiles: {}, ...fields, name, createdAt: at, updatedAt: at,
  });
  if (input.client) await setClient(store, id, input.client, now);
  return ok({ id, name });
}

export async function projectUpdate(store, input, now) {
  const project = await projectFor(store, input.id ?? input.name);
  const fields = plainFields(input);
  if (!project || !fields) return bad('Name a project that exists, with fields that are valid');
  await store.merge(`work_projects/${project.id}`, { ...fields, updatedAt: now.toISOString() });
  if (input.client !== undefined) await setClient(store, project.id, input.client, now);
  return ok({ id: project.id, name: fields.name ?? project.name, changed: [...Object.keys(fields), ...(input.client !== undefined ? ['client'] : [])] });
}

/** Who is on a project: its members, who runs it, whether they see every task; and everyone's sight of its things with it. */
export async function projectShare(store, input, now) {
  const project = await projectFor(store, input.id ?? input.name);
  const members = await peopleFor(store, input.members);
  const admins = await peopleFor(store, input.admins ?? []);
  if (!project || !members || !admins) return bad('Name a project, and members who are guests of his');
  const memberUids = members.map((m) => m.uid).filter((uid) => uid !== 'owner');
  const adminUids = admins.map((a) => a.uid).filter((uid) => memberUids.includes(uid));
  const guestsSeeAll = input.seeAll === undefined ? !!project.guestsSeeAll : input.seeAll === true;
  const memberProfiles = Object.fromEntries(members.filter((m) => m.uid !== 'owner').map((m) => [m.uid, { name: m.name, photoUrl: null }]));
  const shared = { ...project, memberUids, guestsSeeAll, adminUids };
  const [projects, tasks, sprints, notes] = await Promise.all(['work_projects', 'work_tasks', 'work_sprints', 'work_notes'].map((c) => store.list(c)));
  const updatedAt = now.toISOString();
  await store.merge(`work_projects/${project.id}`, { memberUids, guestsSeeAll, adminUids, memberProfiles: { ...project.memberProfiles, ...memberProfiles }, updatedAt });
  const sharingOf = (id) => (id === project.id ? shared : projects.find((p) => p.id === id) ?? null);
  for (const { id, viewerUids } of staleViewers(tasks.map(normalizeTask).filter((t) => isInProject(t, project.id)), shared, sharingOf)) await store.merge(`work_tasks/${id}`, { viewerUids, updatedAt });
  for (const { id, viewerUids } of staleSprintViewers(sprints, shared)) await store.merge(`work_sprints/${id}`, { viewerUids, updatedAt });
  for (const { id, viewerUids, editorUids } of staleNoteViewers(notes.filter((n) => n.projectId === project.id).map(normalizeNote), shared)) await store.merge(`work_notes/${id}`, { viewerUids, editorUids, updatedAt });
  return ok({ id: project.id, members: members.map((m) => m.name ?? 'him'), seeAll: guestsSeeAll });
}

export async function projectDelete(store, input, now) {
  const project = await projectFor(store, input.id ?? input.name);
  if (!project) return bad('There is no such project');
  const [projects, tasks, sprints, notes, secret] = await Promise.all([
    store.list('work_projects'), store.list('work_tasks'), store.list('work_sprints'), store.list('work_notes'), store.get(`work_projects_private/${project.id}`),
  ]);
  const kept = ({ id, ...fields }, collection) => ({ path: `${collection}/${id}`, fields });
  const { deleted, unlinked } = splitTasks(tasks.map(normalizeTask), project.id);
  const docs = [
    kept(project, 'work_projects'), ...(secret ? [{ path: `work_projects_private/${project.id}`, fields: secret }] : []),
    ...deleted.map((t) => kept(t, 'work_tasks')), ...sprints.filter((s) => s.projectId === project.id).map((s) => kept(s, 'work_sprints')),
    ...notes.filter((n) => n.projectId === project.id).map((n) => kept(n, 'work_notes')),
  ];
  const restoreId = await discard(store, { kind: 'project', name: project.name }, { docs, changed: unlinked.map((t) => kept(t, 'work_tasks')) }, now);
  for (const task of unlinked) {
    const projectIds = task.projectIds.filter((p) => p !== project.id);
    const viewerUids = viewersOf(task, projects.filter((p) => projectIds.includes(p.id)));
    await store.merge(`work_tasks/${task.id}`, { projectIds, projectId: projectIds[0] ?? null, viewerUids, updatedAt: now.toISOString() });
  }
  return ok({ deleted: project.name, tasks: deleted.length, restore: restoreId });
}
