// What the MCP tools read: Haus's records, with the bot's service account, read-only (no function that writes is used).
// A list is kept for a minute, so several questions in a row don't read it again (the free plan counts every document).

import { listDocuments, listLatest } from '../lib/firestore.js';

const KEEP_MS = 60_000;

/** Remembers each answer for a minute; a failed read is not remembered. */
export function cached(read, now = () => Date.now()) {
  const kept = new Map();
  return (...args) => {
    const key = JSON.stringify(args);
    const hit = kept.get(key);
    if (hit && now() - hit.at < KEEP_MS) return hit.value;
    const value = read(...args);
    kept.set(key, { at: now(), value });
    value.catch(() => kept.delete(key));
    return value;
  };
}

export const firestoreSource = () => ({
  list: cached((collection) => listDocuments(collection)),
  latest: cached((collection, field, count) => listLatest(collection, field, count)),
});
