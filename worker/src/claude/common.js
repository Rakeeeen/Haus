// What every one of Claude's writes shares: the answers, the checks on what is asked, and finding things by id or name.
export const STATUSES = ['todo', 'doing', 'hold', 'done', 'dropped'];
export const PRIORITIES = ['low', 'medium', 'high'];
export const PROJECT_STATUSES = ['active', 'planning', 'maintenance', 'paused', 'done'];
/** A write that found the value changed under it is tried again from the new one; several asked at once take turns. */
export const TRIES = 12;
export const giveWay = (attempt) => new Promise((done) => setTimeout(done, Math.random() * 40 * attempt));

export const ok = (body) => ({ status: 200, body });
export const bad = (error) => ({ status: 400, body: { error } });
export const newId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 20);
export const line = (value, most = 300) => (typeof value === 'string' && value.trim() && value.trim().length <= most ? value.trim() : null);
export const dayString = (value) => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null);
const safe = (id) => /^[\w-]{1,64}$/.test(String(id));
export const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

/** A document by its id, or null (an id that isn't one is never put in a path). */
export async function byId(store, collection, id) {
  if (!safe(id)) return null;
  const found = await store.get(`${collection}/${id}`);
  return found ? { ...found, id: String(id) } : null;
}

/** A project by its id or its name. */
export async function projectFor(store, wanted) {
  const projects = await store.list('work_projects');
  return projects.find((p) => p.id === wanted) ?? projects.find((p) => same(p.name, wanted)) ?? null;
}

/**
 * The people named, as tasks and projects keep them: Hamed as `owner`, a guest by uid (found by name or e-mail). Null if
 * any of them isn't known: nobody is given something by a guess.
 */
export async function peopleFor(store, names) {
  if (!Array.isArray(names)) return null;
  const guests = await store.list('guest_profiles');
  const found = names.map((name) => (['owner', 'me', 'حامد', 'hamed'].some((n) => same(n, name)) ? { uid: 'owner' }
    : guests.filter((g) => same(g.name ?? '', name) || same(g.email ?? '', name)).map((g) => ({ uid: g.id, name: g.name || g.email }))[0]));
  return found.every(Boolean) ? found : null;
}

/** Reads one of the dashboard's values, lets `change` say what it becomes, and writes it only if nothing else did meanwhile. */
export async function changeValue(store, key, change, at) {
  const path = `dashboard/${key}`;
  for (let attempt = 1; attempt <= TRIES; attempt += 1) {
    const { fields, updateTime } = await store.getAt(path);
    const next = change(fields?.value);
    if (await store.commit([{ path, fields: { value: next, updatedAt: at }, updateTime }])) return true;
    await giveWay(attempt);
  }
  return false;
}
