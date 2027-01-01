import { describe, expect, it } from 'vitest';
import { claudeRequest } from './claude.js';

/** A pretend database that keeps what is written, and refuses a commit or a conditional write that is out of date. */
function pretend(docs = {}) {
  const versions = {};
  const at = (path) => (path in docs ? String(versions[path] ?? 0) : null);
  const put = (path, value) => { docs[path] = value; versions[path] = (versions[path] ?? 0) + 1; };
  const store = {
    get: async (path) => docs[path] ?? null,
    getAt: async (path) => ({ fields: docs[path] ?? null, updateTime: at(path) }),
    list: async (collection) => Object.entries(docs).filter(([p]) => p.startsWith(`${collection}/`)).map(([p, d]) => ({ id: p.split('/')[1], ...d })),
    set: async (path, value) => put(path, value),
    merge: async (path, fields) => { if (!(path in docs)) return false; put(path, { ...docs[path], ...fields }); return true; },
    setKey: async (path, keys, value, alongside) => {
      const root = structuredClone(docs[path] ?? {});
      const parent = keys.slice(0, -1).reduce((at, key) => (at[key] ??= {}), root);
      if (value === undefined) delete parent[keys.at(-1)]; else parent[keys.at(-1)] = value;
      put(path, { ...root, ...alongside });
    },
    commit: async (writes) => {
      if (writes.some((w) => w.updateTime !== at(w.path))) return false;
      writes.forEach((w) => put(w.path, w.fields));
      return true;
    },
  };
  return { docs, deps: { store, prayer: async () => ({ Fajr: '05:00', Maghrib: '17:00', Isha: '18:30' }) } };
}
const noon = new Date('2026-12-15T12:00:00+02:00'); // a Tuesday
const ask = (deps, input, now = noon) => claudeRequest(deps, input, now);
const made = (docs, col) => Object.entries(docs).filter(([p]) => p.startsWith(`${col}/`)).map(([p, d]) => ({ id: p.split('/')[1], ...d }));

describe('what Claude may write (SPEC 1.6): everything but money', () => {
  it('adds a task as the app would: numbered, his, dated, stamped', async () => {
    const { docs, deps } = pretend({ 'work_tasks/a': { no: 4 }, 'work_projects/p': { name: 'Haus', memberUids: [], guestsSeeAll: false } });
    const got = await ask(deps, { action: 'task_add', title: 'اشتري لبن', date: '2026-12-16', project: 'haus' });
    expect(got.status).toBe(200);
    const task = made(docs, 'work_tasks').find((t) => t.title === 'اشتري لبن');
    expect(task).toMatchObject({ no: 5, date: '2026-12-16', projectIds: ['p'], projectId: 'p', assigneeUids: ['owner'], status: 'todo', updatedAt: noon.toISOString() });
  });

  it('changes a task and says when it was finished; an unknown one is refused', async () => {
    const { docs, deps } = pretend({ 'work_tasks/a': { no: 1, title: 'x', status: 'todo', doneAt: null } });
    await ask(deps, { action: 'task_update', id: 'a', status: 'done' });
    expect(docs['work_tasks/a']).toMatchObject({ status: 'done', doneAt: noon.toISOString(), updatedAt: noon.toISOString() });
    expect((await ask(deps, { action: 'task_update', id: 'nope', status: 'done' })).status).toBe(400);
  });

  it('writes notes and pages, adds to one, and never touches who may see it', async () => {
    const { docs, deps } = pretend({ 'work_notes/n': { markdown: 'أول', title: 't', guestEmails: ['a@b.c'] } });
    await ask(deps, { action: 'note_add', text: 'فكرة' });
    expect(made(docs, 'work_notes').some((n) => n.markdown === 'فكرة' && n.viewerUids.length === 0)).toBe(true);
    await ask(deps, { action: 'note_append', id: 'n', text: 'تاني', guestEmails: ['x@y.z'] });
    expect(docs['work_notes/n']).toMatchObject({ markdown: 'أول\n\nتاني', guestEmails: ['a@b.c'] });
  });

  it('counts water by the app’s rules: up to the goal, and refused once the day is closed', async () => {
    const { docs, deps } = pretend({ 'dashboard/hydration_glasses': { value: 11 } });
    const got = await ask(deps, { action: 'water', glasses: 3 });
    expect(got.body.glasses).toBe(12);
    expect(docs['dashboard/hydration_glasses'].value).toBe(12);
    expect((await ask(deps, { action: 'water', glasses: -20 })).body.glasses).toBe(0);
    const late = await ask(deps, { action: 'water', glasses: 1 }, new Date('2026-12-15T20:00:00+02:00'));
    expect(late.status).toBe(200); // a late glass goes to the day that just closed
    const friday = await ask(deps, { action: 'water', glasses: 1 }, new Date('2026-12-18T12:00:00+02:00'));
    expect(friday.status).toBe(400);
  });

  it('keeps one weighing to a date', async () => {
    const { docs, deps } = pretend({ 'dashboard/health_weights': { value: [{ date: '2026-12-15', kg: 80 }] } });
    await ask(deps, { action: 'weight', kg: 79.5 });
    expect(docs['dashboard/health_weights'].value).toEqual([{ date: '2026-12-15', kg: 79.5 }]);
  });

  it('has no way to money, sharing or deleting', async () => {
    const { deps } = pretend();
    for (const action of ['finance', 'share', 'delete', 'task_delete', undefined]) expect((await ask(deps, { action })).status).toBe(400);
  });

  it('puts a task in a block of its day by name, takes it out, and says what the day has when there is no such block', async () => {
    const blocks = [{ id: 'b1', title: 'Deep work', start: '2026-12-15T09:00:00+02:00', end: '2026-12-15T11:00:00+02:00' }, { id: 'b2', title: 'Admin', start: '2026-12-15T13:00:00+02:00', end: '2026-12-15T14:00:00+02:00' }];
    const { docs, deps } = pretend({ 'work_tasks/a': { no: 1, title: 'x', date: '2026-12-15' }, 'dashboard/calendar_blocks': { value: { blocks, fetchedAt: 'x' } } });
    expect((await ask(deps, { action: 'task_block', id: 'a', block: 'deep work' })).body).toMatchObject({ block: 'Deep work', day: '2026-12-15' });
    expect(docs['dashboard/block_links'].value.tasks.a).toEqual({ id: 'b1', day: '2026-12-15', title: 'Deep work' });
    expect((await ask(deps, { action: 'task_block', id: 'a', block: 'gym' })).body.error).toContain('Admin');
    await ask(deps, { action: 'task_block', id: 'a', block: '' });
    expect(docs['dashboard/block_links'].value.tasks.a).toBeUndefined();
  });

  it('deletes keeping a copy, marks it for devices, and brings it back', async () => {
    const { docs, deps } = pretend({ 'work_tasks/a': { no: 1, title: 'x', updatedAt: 'before' }, 'work_tasks/a/comments/c': { text: 'hi' } });
    deps.store.list = async (collection) => Object.entries(docs).filter(([p]) => p.startsWith(`${collection}/`) && p.split('/').length === collection.split('/').length + 1).map(([p, d]) => ({ id: p.split('/').pop(), ...d }));
    deps.store.remove = async (path) => { delete docs[path]; };
    const gone = await ask(deps, { action: 'task_delete', id: 'a' });
    expect(gone.status).toBe(200);
    expect(docs['work_tasks/a']).toBeUndefined();
    expect(docs['work_tasks/a/comments/c']).toBeUndefined();
    expect(docs['work_tasks_deleted/a']).toEqual({ at: noon.toISOString() });
    await ask(deps, { action: 'restore' });
    expect(docs['work_tasks/a']).toMatchObject({ title: 'x', updatedAt: noon.toISOString() });
    expect(docs['work_tasks/a/comments/c']).toMatchObject({ text: 'hi' });
  });

  it('deletes a project with what is only its own, keeps a task that is in another too, and puts all back', async () => {
    const { docs, deps } = pretend({
      'work_projects/p': { name: 'Old', memberUids: [] }, 'work_projects/q': { name: 'Stays', memberUids: [] },
      'work_tasks/a': { no: 1, projectIds: ['p'], projectId: 'p' }, 'work_tasks/b': { no: 2, projectIds: ['p', 'q'], projectId: 'p' },
    });
    deps.store.remove = async (path) => { delete docs[path]; };
    expect((await ask(deps, { action: 'project_delete', name: 'old' })).body).toMatchObject({ deleted: 'Old', tasks: 1 });
    expect(docs['work_tasks/a']).toBeUndefined();
    expect(docs['work_tasks/b']).toMatchObject({ projectIds: ['q'], projectId: 'q' });
    await ask(deps, { action: 'restore' });
    expect(docs['work_projects/p']).toMatchObject({ name: 'Old' });
    expect(docs['work_tasks/b'].projectIds).toEqual(['p', 'q']);
  });

  it('gives a task only to people it knows, and has no way to money', async () => {
    const { docs, deps } = pretend({ 'work_tasks/a': { no: 1, assigneeUids: ['owner'], projectIds: [] }, 'guest_profiles/g1': { name: 'Mona' } });
    expect((await ask(deps, { action: 'task_update', id: 'a', people: ['Nobody'] })).status).toBe(400);
    await ask(deps, { action: 'task_update', id: 'a', people: ['mona'] });
    expect(docs['work_tasks/a']).toMatchObject({ assigneeUids: ['g1'], assigneeUid: 'g1', assignee: 'Mona' });
    for (const action of ['finance', 'bank', 'debt', 'money_add']) expect((await ask(deps, { action })).status).toBe(400);
  });

  it('sets goals, takes off what was eaten, and invites a guest', async () => {
    const { docs, deps } = pretend({ 'dashboard/health_month_2026_12': { value: { '2026-12-15': { items: [{ name: 'عيش', kcal: 100 }, { name: 'بيض', kcal: 150 }] } } } });
    await ask(deps, { action: 'goals', budget: 1800, water: 10 });
    expect(docs['dashboard/health_settings'].value).toMatchObject({ budget: 1800 });
    expect(docs['dashboard/water_goal'].value).toBe(10);
    expect((await ask(deps, { action: 'eaten_remove', name: 'عيش', date: '2026-12-15' })).body.removed).toMatchObject({ kcal: 100 });
    expect(docs['dashboard/health_month_2026_12'].value['2026-12-15'].items).toEqual([{ name: 'بيض', kcal: 150 }]);
    await ask(deps, { action: 'guest', email: 'Mona@Example.com', name: 'Mona' });
    expect(docs['members/mona@example.com']).toMatchObject({ email: 'mona@example.com', active: true, name: 'Mona' });
  });
});

describe('Slack hears of Claude’s tasks as of his own (SPEC 15.6)', () => {
  const team = () => ({
    'guest_profiles/sara': { email: 'sara@x.test', name: 'Sara Ali' },
    'work_tasks/a': { no: 1, title: 'Logo', status: 'todo', assigneeUids: ['sara'], viewerUids: ['sara'] },
  });
  /** The pretend database with a Slack that only remembers whom it was asked to write to. */
  function withSlack(slack) {
    const { docs, deps } = pretend(team());
    const sent = [];
    const remember = { dm: async (to) => (sent.push(to), true), post: async (to) => sent.push(to) };
    return { docs, sent, deps: { ...deps, ownerUid: 'boss', ownerName: 'Hamed', updatesChannel: 'C1', appUrl: 'https://haus.test', slack: slack ?? remember } };
  }

  it('messages the person given a new task, and the team’s channel', async () => {
    const { deps, sent } = withSlack();
    const got = await ask(deps, { action: 'task_add', title: 'Poster', people: ['sara@x.test'] });
    expect(sent).toEqual(['sara@x.test', 'C1']);
    expect(got.body.slackMessages).toBe(2);
  });

  it('says in the channel what changed', async () => {
    const { deps, sent } = withSlack();
    await ask(deps, { action: 'task_update', id: 'a', status: 'done' });
    expect(sent).toEqual(['C1']);
  });

  it('keeps the task when Slack is down', async () => {
    const down = async () => { throw new Error('Slack is down'); };
    const { docs, deps } = withSlack({ dm: down, post: down });
    const got = await ask(deps, { action: 'task_add', title: 'Poster', people: ['sara@x.test'] });
    expect(got.status).toBe(200);
    expect(made(docs, 'work_tasks').some((t) => t.title === 'Poster')).toBe(true);
  });
});
