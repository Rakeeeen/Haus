/**
 * The trash (SPEC 15.12): what is deleted is kept a month and can be brought back, whether he deleted it or Claude did.
 * Money is never put in it: a copy there would be readable without the money's lock (⌘Z covers it).
 */
export type TrashKind = 'task' | 'project' | 'sprint' | 'note' | 'page' | 'comment' | 'guest' | 'request' | 'crash' | 'text' | 'eaten' | 'food' | 'figure';

/** A document as it was stored: where, and what it held. */
export interface Kept { path: string; fields: Record<string, unknown> }

export interface TrashEntry {
  id: string;
  kind: TrashKind;
  /** What it was called, for the list. */
  name: string;
  at: string;
  /** What was deleted. */
  docs: Kept[];
  /** What was only changed on the way (a task taken out of a deleted sprint), as it was before. */
  changed?: Kept[];
  /** One thing taken out of a list inside a document, rather than a whole document. */
  item?: { path: string; keys: string[]; value: Record<string, unknown> };
}

export const TRASH_DAYS = 30;

export const isExpired = (entry: Pick<TrashEntry, 'at'>, now: Date = new Date()): boolean =>
  now.getTime() - Date.parse(entry.at) > TRASH_DAYS * 24 * 3600_000;

/** The same entry for the same thing, so it can be found again by where it was. */
export const trashId = (path: string): string => path.replace(/\//g, '_');

/** A document as it is written back: stamped now where it carries `updatedAt`, so it wins over the mark of its deletion. */
export const restamped = (fields: Record<string, unknown>, at: string): Record<string, unknown> =>
  ('updatedAt' in fields ? { ...fields, updatedAt: at } : fields);

const idOf = (item: unknown) => (item as { id?: unknown; date?: unknown }).id ?? (item as { date?: unknown }).date;

/** `value` with `item` back in the list found along `keys`; unchanged if it is there already. */
export function withItem(value: unknown, keys: readonly string[], item: Record<string, unknown>): unknown {
  if (keys.length) {
    const held = (value ?? {}) as Record<string, unknown>;
    return { ...held, [keys[0]]: withItem(held[keys[0]], keys.slice(1), item) };
  }
  const list = Array.isArray(value) ? value : [];
  return list.some((other) => idOf(other) === idOf(item)) ? list : [...list, item];
}
