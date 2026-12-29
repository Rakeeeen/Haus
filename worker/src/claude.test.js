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
});
