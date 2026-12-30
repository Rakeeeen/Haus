// The questions Claude can ask about Haus. Every one only reads.

import { libraryTools } from './libraryTools.js';
import { moneyTools } from './moneyTools.js';
import { workTools } from './workTools.js';

/** Stored values that are keys: no tool ever shows them (`sms_key` lets its holder add a bank message). */
const SECRET_IDS = ['sms_key'];

/** `source` reads the records (see source.js); `now` is the clock. */
export function createTools(unfiltered, now = () => new Date()) {
  const source = { ...unfiltered, list: async (name) => (await unfiltered.list(name)).filter((d) => !SECRET_IDS.includes(d.id)) };
  const dashboard = async () => Object.fromEntries((await source.list('dashboard')).map((d) => [d.id, d.value]));
  return [...workTools(source, dashboard, now), ...libraryTools(source), ...moneyTools(dashboard, now)];
}
