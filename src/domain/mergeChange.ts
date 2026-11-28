/**
 * Applying one device's change on top of a newer value: only what the device actually changed is carried over, so a screen that
 * was looking at an old copy (a phone just opened) can't wipe what another device saved since.
 *
 * `before` is what the device was looking at, `after` what it made of it, `current` what is saved now. Maps are merged key by
 * key and lists of items with an `id` item by item; anything else (a number, a list without ids) that was changed takes the new
 * value, so counters should be written as `prev => next` instead.
 */
export function mergeChange(before: unknown, after: unknown, current: unknown): unknown {
  if (same(before, after)) return current;
  if (same(before, current)) return after;
  // Cleared elsewhere (a focus session finished on another device) stays cleared: editing it must not bring it back.
  if (current === null && isMap(before) && isMap(after)) return null;
  if (isMap(before) && isMap(after) && isMap(current)) return mergeMaps(before, after, current);
  if (isIdList(before) && isIdList(after) && isIdList(current)) return mergeLists(before, after, current);
  return after;
}

/** Equal as stored: the same JSON, whatever order a map's keys came in. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((item, i) => same(item, b[i]));
  if (!isMap(a) || !isMap(b)) return false;
  const keys = Object.keys(a).filter((k) => a[k] !== undefined);
  return keys.length === Object.keys(b).filter((k) => b[k] !== undefined).length && keys.every((k) => same(a[k], b[k]));
}

type Dict = Record<string, unknown>;
type Item = Dict & { id: string };

const isMap = (v: unknown): v is Dict => typeof v === 'object' && v !== null && !Array.isArray(v);
const isIdList = (v: unknown): v is Item[] => Array.isArray(v) && v.every((item) => isMap(item) && typeof item.id === 'string');

function mergeMaps(before: Dict, after: Dict, current: Dict): Dict {
  const result: Dict = { ...current };
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (!(key in after)) delete result[key];
    else if (!same(before[key], after[key])) result[key] = mergeChange(before[key], after[key], current[key]);
  }
  return result;
}

function mergeLists(before: Item[], after: Item[], current: Item[]): Item[] {
  const was = new Map(before.map((item) => [item.id, item]));
  const now = new Map(after.map((item) => [item.id, item]));
  const kept = current
    .filter((item) => !was.has(item.id) || now.has(item.id))
    .map((item) => (was.has(item.id) && now.has(item.id) ? (mergeChange(was.get(item.id), now.get(item.id), item) as Item) : item));
  const held = new Set(kept.map((item) => item.id));
  const added = after.filter((item) => !was.has(item.id) && !held.has(item.id));
  // A list that grows at its head (a log, newest first) keeps doing so.
  const atHead = added.length > 0 && !was.has(after[0].id);
  return atHead ? [...added, ...kept] : [...kept, ...added];
}
