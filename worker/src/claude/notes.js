// Claude's writes to notes and pages: writing, changing, moving and deleting.
import { descendantsOf, dropPageLink, isPage } from '@/domain/work/pages';
import { viewersOfNote } from '@/domain/work/sharing';
import { TRIES, bad, byId, giveWay, line, newId, ok, projectFor } from './common.js';
import { discard } from './trash.js';

/** The project a request names, with who reads a note there; `{ error }` for one that isn't. */
async function placeIn(store, name) {
  const project = name ? await projectFor(store, name) : null;
  if (name && !project) return { error: 'There is no such project' };
  return { projectId: project?.id ?? null, viewerUids: viewersOfNote(project?.id ?? null, undefined, project ? [{ id: project.id, memberUids: project.memberUids ?? [] }] : []) };
}

/** A note, or with `page` one of his pages (inside `parent`, a page's id). */
export async function noteAdd(store, input, now) {
  const text = line(input.text, 100_000);
  const title = input.title === undefined ? '' : line(input.title);
  if (!text || title === null) return bad('Give the text (and a title if it has one)');
  const { error, ...place } = await placeIn(store, input.project);
  if (error) return bad(error);
  const parent = input.parent ? await byId(store, 'work_notes', input.parent) : null;
  if (input.parent && !parent) return bad('There is no such page to put it in');
  const id = newId();
  const at = now.toISOString();
  await store.set(`work_notes/${id}`, {
    title, markdown: text, ...place, editorUids: [], createdAt: at, updatedAt: at,
    ...(input.page ? { kind: 'page', icon: '', parentId: parent?.id ?? null } : {}),
  });
  return ok({ id, kind: input.page ? 'page' : 'note' });
}

/** Text added under what a note or page holds; nothing already there is changed. */
export async function noteAppend(store, input, now) {
  const text = line(input.text, 100_000);
  const note = await byId(store, 'work_notes', input.id);
  if (!note || !text) return bad('Give the id of a note or page that exists, and the text');
  const path = `work_notes/${note.id}`;
  // Written only over what was read: two additions asked at once must both be there.
  for (let attempt = 1; attempt <= TRIES; attempt += 1) {
    const { fields, updateTime } = await store.getAt(path);
    const markdown = fields.markdown ? `${fields.markdown.replace(/\s+$/, '')}\n\n${text}` : text;
    if (await store.commit([{ path, fields: { ...fields, markdown, updatedAt: now.toISOString() }, updateTime }])) return ok({ id: note.id });
    await giveWay(attempt);
  }
  return bad('It kept changing while being written: try again');
}

/** A new title, text (replacing what is there: the old is kept to bring back), project or parent page. */
export async function noteUpdate(store, input, now) {
  const note = await byId(store, 'work_notes', input.id);
  if (!note) return bad('Give the id of a note or page that exists');
  const patch = {};
  if (input.title !== undefined) patch.title = line(input.title) ?? '';
  if (input.text !== undefined) patch.markdown = line(input.text, 100_000) ?? '';
  if (input.project !== undefined) {
    const { error, ...place } = await placeIn(store, input.project);
    if (error) return bad(error);
    Object.assign(patch, place);
  }
  if (input.parent !== undefined && isPage(note)) {
    const parent = input.parent ? await byId(store, 'work_notes', input.parent) : null;
    const pages = (await store.list('work_notes')).filter(isPage);
    if (input.parent && (!parent || parent.id === note.id || descendantsOf(pages, note.id).some((p) => p.id === parent.id))) return bad('A page can’t go there');
    patch.parentId = parent?.id ?? null;
  }
  const { id, ...before } = note;
  const restore = input.text !== undefined ? await discard(store, { kind: 'text', name: note.title }, { docs: [], changed: [{ path: `work_notes/${id}`, fields: before }] }, now) : null;
  await store.merge(`work_notes/${id}`, { ...patch, updatedAt: now.toISOString() });
  return ok({ id, changed: Object.keys(patch), ...(restore ? { restore } : {}) });
}

/** A page goes with the pages inside it, and its block leaves the page it sat in (as the app does). */
export async function noteDelete(store, input, now) {
  const note = await byId(store, 'work_notes', input.id);
  if (!note) return bad('Give the id of a note or page that exists');
  const pages = isPage(note) ? (await store.list('work_notes')).filter(isPage) : [];
  const gone = [note, ...(isPage(note) ? descendantsOf(pages, note.id) : [])];
  const docs = gone.map(({ id, ...fields }) => ({ path: `work_notes/${id}`, fields }));
  const parent = note.parentId ? pages.find((p) => p.id === note.parentId) : null;
  const changed = parent ? [{ path: `work_notes/${parent.id}`, fields: Object.fromEntries(Object.entries(parent).filter(([k]) => k !== 'id')) }] : [];
  const restoreId = await discard(store, { kind: isPage(note) ? 'page' : 'note', name: note.title }, { docs, changed }, now);
  if (parent) await store.merge(`work_notes/${parent.id}`, { markdown: dropPageLink(parent.markdown ?? '', note.id), updatedAt: now.toISOString() });
  return ok({ deleted: note.title, pages: gone.length, restore: restoreId });
}
