// What Claude deletes is kept whole (`claude_trash`) so it can be brought back. Each deletion leaves the marker the app
// leaves (`<collection>_deleted`), so a device reading by changes learns of it.
import { bad, byId, newId, ok } from './common.js';

/** `docs` are deleted (as `{ path, fields }`); `changed` are documents rewritten on the way, kept as they were. */
export async function discard(store, label, { docs, changed = [] }, now) {
  const at = now.toISOString();
  const id = newId();
  await store.set(`claude_trash/${id}`, { label, at, docs, changed });
  for (const { path } of docs) {
    await store.remove(path);
    const [collection, docId, ...deeper] = path.split('/');
    if (!deeper.length) await store.set(`${collection}_deleted/${docId}`, { at });
  }
  return id;
}

/** Brings back a deletion (the latest unless one is named), stamped now so it wins over the marker it left. */
export async function restore(store, input, now) {
  const found = input.id ? await byId(store, 'claude_trash', input.id)
    : (await store.list('claude_trash')).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0];
  if (!found) return bad('There is nothing to bring back');
  const updatedAt = now.toISOString();
  for (const { path, fields } of [...found.docs, ...(found.changed ?? [])]) await store.set(path, { ...fields, updatedAt });
  await store.remove(`claude_trash/${found.id}`);
  return ok({ restored: found.label, documents: found.docs.length });
}
