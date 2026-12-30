// What Claude deletes goes to the one trash (`trash`, the app's too: data/trash.ts), to be brought back from Settings or by
// asking. Each deletion leaves the marker the app leaves (`<collection>_deleted`), so a device reading by changes learns of it.
import { restamped, trashId, withItem } from '@/domain/trash';
import { bad, byId, changeValue, newId, ok } from './common.js';

/** `docs` are deleted (as `{ path, fields }`); `changed` are documents rewritten on the way, kept as they were. */
export async function discard(store, { kind, name }, { docs, changed = [] }, now) {
  const at = now.toISOString();
  const id = docs.length ? trashId(docs[0].path) : newId();
  await store.set(`trash/${id}`, { kind, name, at, docs, changed });
  for (const { path } of docs) {
    await store.remove(path);
    const [collection, docId, ...deeper] = path.split('/');
    if (collection.startsWith('work_') && !deeper.length) await store.set(`${collection}_deleted/${docId}`, { at });
  }
  return id;
}

/** One thing taken out of a list inside a document: `item` says where it was, so it can go back there. */
export async function keepItem(store, { kind, name }, item, now) {
  const id = newId();
  await store.set(`trash/${id}`, { kind, name, at: now.toISOString(), docs: [], item });
  return id;
}

/** Brings back a deletion (the latest unless one is named), stamped now so it wins over the marker it left. */
export async function restore(store, input, now) {
  const found = input.id ? await byId(store, 'trash', input.id)
    : (await store.list('trash')).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0];
  if (!found) return bad('There is nothing to bring back');
  const at = now.toISOString();
  if (found.item) {
    const { path, keys, value } = found.item;
    await changeValue(store, path.split('/')[1], (saved) => withItem(saved, keys, value), at);
  }
  for (const { path, fields } of [...(found.docs ?? []), ...(found.changed ?? [])]) await store.set(path, restamped(fields, at));
  await store.remove(`trash/${found.id}`);
  return ok({ restored: found.name });
}
