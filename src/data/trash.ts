import { useEffect, useState } from 'react';
import { collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, runTransaction, setDoc, writeBatch } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { markDeleted } from '@/data/deltaSync';
import { watchQuery } from '@/data/sharedDoc';
import { isOwnerScope } from '@/data/dataScope';
import { isExpired, restamped, trashId, withItem, type Kept, type TrashEntry, type TrashKind } from '@/domain/trash';
import { withoutUndefined } from '@/domain/withoutUndefined';
import { pushUndo, type Step } from '@/lib/undoStack';

const TRASH = 'trash';
const failed = (error: unknown) => console.warn('Trash:', error);
/** Devices reading the work by its changes need a mark for what is gone (data/deltaSync). */
const marksDeletion = (path: string) => path.startsWith('work_') && path.split('/').length === 2;

export interface Removal {
  kind: TrashKind;
  name: string;
  /** What ⌘Z calls it. */
  label: string;
  /** The documents to delete. */
  paths: string[];
  /** Fields to change on the way, kept as they were. */
  changes?: { path: string; patch: Record<string, unknown> }[];
}

interface Taken { docs: Kept[]; changed: Kept[] }

const read = async (path: string): Promise<Kept | null> => {
  const snap = await getDoc(doc(db, path));
  return snap.exists() ? { path, fields: snap.data() } : null;
};

const entryOf = (entry: Omit<TrashEntry, 'id' | 'at'>) => withoutUndefined({ ...entry, at: new Date().toISOString() });

/** Writes a copy of what has gone to the trash (Hamed's alone). */
export function keepInTrash(entry: Omit<TrashEntry, 'id' | 'at'>, id: string = trashId(entry.docs[0]?.path ?? entry.item!.path)): void {
  if (isOwnerScope()) void setDoc(doc(db, TRASH, id), entryOf(entry)).catch(failed);
}

/** One thing taken out of a list inside a document (a food eaten, a saved food): kept with where it was. */
export const keepItem = (kind: TrashKind, name: string, item: NonNullable<TrashEntry['item']>): void =>
  keepInTrash({ kind, name, docs: [], item }, `${kind}_${String(item.value.id ?? Date.now())}`);

/** For a thing brought back some other way: its copy goes. */
export const forgetTrash = (path: string): void => { if (isOwnerScope()) void deleteDoc(doc(db, TRASH, trashId(path))).catch(failed); };

/**
 * Deletes, the copy in the same write (so neither happens without the other, with or without a network). `done` settles when
 * the server has it; offline that is later, so ⌘Z doesn't wait for it.
 */
async function takeAway({ kind, name, paths, changes = [] }: Removal): Promise<{ taken: Taken; done: Promise<void> }> {
  const docs = (await Promise.all(paths.map(read))).filter((kept): kept is Kept => kept !== null);
  const changed = (await Promise.all(changes.map((change) => read(change.path)))).filter((kept): kept is Kept => kept !== null);
  const batch = writeBatch(db);
  // A guest has ⌘Z alone: the trash is Hamed's, and writing to it would refuse their whole deletion.
  if (isOwnerScope() && docs.length) batch.set(doc(db, TRASH, trashId(docs[0].path)), entryOf({ kind, name, docs, ...(changed.length ? { changed } : {}) }));
  paths.forEach((path) => batch.delete(doc(db, path)));
  changes.forEach((change) => batch.set(doc(db, change.path), withoutUndefined(change.patch), { merge: true }));
  const done = batch.commit().then(() => {
    paths.filter(marksDeletion).forEach((path) => { const [collectionName, id] = path.split('/'); void markDeleted(collectionName, id); });
  });
  return { taken: { docs, changed }, done };
}

async function putBack({ docs, changed }: Taken): Promise<void> {
  const batch = writeBatch(db);
  const at = new Date().toISOString();
  [...docs, ...changed].forEach(({ path, fields }) => batch.set(doc(db, path), restamped(fields, at)));
  await batch.commit();
  if (docs[0]) forgetTrash(docs[0].path);
}

const bringBack = (removal: Removal, taken: Taken): Step => async () => { await putBack(taken); return goAgain(removal); };
const goAgain = (removal: Removal): Step => async () => {
  const { taken, done } = await takeAway(removal);
  done.catch(failed);
  return bringBack(removal, taken);
};

/** Deletes, keeping a copy, and makes ⌘Z bring it all back. */
export async function deleteToTrash(removal: Removal): Promise<void> {
  const { taken, done } = await takeAway(removal);
  pushUndo({ label: removal.label, undo: bringBack(removal, taken) });
  await done;
}

/** Brings back what an entry holds. */
export async function restoreEntry(entry: TrashEntry): Promise<void> {
  if (entry.item) {
    const { path, keys, value } = entry.item;
    const ref = doc(db, path);
    await runTransaction(db, async (t) => {
      const saved = (await t.get(ref)).data()?.value;
      t.set(ref, { value: withItem(saved, keys, value), updatedAt: new Date().toISOString() });
    });
  }
  if (entry.docs.length || entry.changed?.length) await putBack({ docs: entry.docs, changed: entry.changed ?? [] });
  await deleteDoc(doc(db, TRASH, entry.id));
}

/** The trash, the newest first; what is over a month old is let go as it is seen. */
export function useTrash(): TrashEntry[] {
  const [entries, setEntries] = useState<TrashEntry[]>([]);
  useEffect(() => watchQuery(TRASH, collection(db, TRASH), (snap) => {
    const all = snap.docs.map((d) => ({ ...(d.data() as Omit<TrashEntry, 'id'>), id: d.id }));
    all.filter((entry) => isExpired(entry)).forEach((entry) => void deleteDoc(doc(db, TRASH, entry.id)).catch(failed));
    setEntries(all.filter((entry) => !isExpired(entry)).sort((a, b) => b.at.localeCompare(a.at)));
  }, failed), []);
  return entries;
}

/** For ⌘Z after a reload: the last thing put in the trash comes back; its name, or null when there is none. */
export async function bringBackLatest(): Promise<string | null> {
  const snap = await getDocs(query(collection(db, TRASH), orderBy('at', 'desc'), limit(1)));
  const found = snap.docs[0];
  const entry = found && { ...(found.data() as Omit<TrashEntry, 'id'>), id: found.id };
  if (!entry || isExpired(entry)) return null;
  await restoreEntry(entry);
  return entry.name;
}
