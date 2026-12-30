// What Claude may change: everything Hamed writes himself, except money. This server writes nothing itself; it asks the
// Worker (worker/src/food.js and claude.js), which can do only what is named there. Offered only where the Worker's
// address and key are set.
import { dayTools, deviceTools, foodTools, guestTools, healthTools } from './writeDaily.js';
import { noteTools } from './writeNotes.js';
import { projectTools, sprintTools, taskTools } from './writeWork.js';

export function writeTools({ url = process.env.HAUS_WORKER_URL, key = process.env.HAUS_FOOD_KEY, fetchImpl = fetch } = {}) {
  if (!url || !key) return [];
  const ask = async (path, body) => {
    const response = await fetchImpl(`${url.replace(/\/$/, '')}/${path}`, { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20_000) });
    const answer = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(answer.error || `Haus refused (${response.status})`);
    return answer;
  };
  /** `destructive` tells Claude's app to ask him before it runs. */
  const at = (path) => (name, action, description, inputSchema, { destructive = false } = {}) =>
    ({ name, description, inputSchema, writes: true, destructive, run: (args = {}) => ask(path, { ...args, action }) });
  const tool = at('write');
  return [...foodTools(at('food')), ...taskTools(tool), ...projectTools(tool), ...sprintTools(tool), ...noteTools(tool), ...dayTools(tool), ...healthTools(tool), ...deviceTools(tool), ...guestTools(tool)];
}
