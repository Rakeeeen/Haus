// Claude's writes to what the Health page keeps beyond logging: goals, taking things off, and an InBody result.
import { byDate } from '@/domain/health/byDate';
import { WATER_GOAL_KEY } from '@/domain/water';
import { foodDayNow } from '../food.js';
import { bad, changeValue, dayString, line, ok, same } from './common.js';
import { keepItem } from './trash.js';

const within = (value, least, most) => (typeof value === 'number' && value >= least && value <= most ? value : null);
const busy = () => bad('It kept changing while being written: try again');

/** His daily goals: calories, steps, sleep (minutes) and glasses of water. */
export async function goals(store, input, now) {
  const asked = { budget: [800, 6000], steps: [500, 60000], sleep: [180, 720], water: [4, 24] };
  const given = Object.keys(asked).filter((key) => input[key] !== undefined);
  if (!given.length || given.some((key) => within(input[key], ...asked[key]) === null)) return bad('Give budget, steps, sleep (minutes) or water (glasses) within reason');
  const at = now.toISOString();
  const { water, ...health } = Object.fromEntries(given.map((key) => [key, input[key]]));
  if (water !== undefined && !(await changeValue(store, WATER_GOAL_KEY, () => water, at))) return busy();
  if (Object.keys(health).length && !(await changeValue(store, 'health_settings', (saved) => ({ budget: 2000, ...saved, ...health }), at))) return busy();
  return ok({ changed: given });
}

/** Takes one thing he ate off a day (the last of that name); it answers with what it took, to be written back if wrong. */
export async function removeEaten(store, input, now, fetchImpl) {
  const day = dayString(input.date) ?? await foodDayNow(now, fetchImpl);
  const name = line(input.name, 80);
  if (!name) return bad('Give the name of what was eaten');
  let removed = null;
  await changeValue(store, `health_month_${day.slice(0, 4)}_${day.slice(5, 7)}`, (saved) => {
    const items = saved?.[day]?.items ?? [];
    const at = items.map((item) => same(item.name, name)).lastIndexOf(true);
    removed = at < 0 ? null : items[at];
    return removed ? { ...saved, [day]: { ...saved[day], items: items.filter((_, i) => i !== at) } } : saved ?? {};
  }, now.toISOString());
  if (!removed) return bad('Nothing by that name on that day');
  await keepItem(store, { kind: 'eaten', name: removed.name }, { path: `dashboard/health_month_${day.slice(0, 4)}_${day.slice(5, 7)}`, keys: [day, 'items'], value: removed }, now);
  return ok({ day, removed });
}

export async function forgetFood(store, input, now) {
  const name = line(input.name, 80);
  let removed = null;
  await changeValue(store, 'health_foods', (foods = []) => {
    removed = foods.find((food) => same(food.name, name)) ?? null;
    return foods.filter((food) => food !== removed);
  }, now.toISOString());
  if (!removed) return bad('No saved food by that name');
  await keepItem(store, { kind: 'food', name: removed.name }, { path: 'dashboard/health_foods', keys: [], value: removed }, now);
  return ok({ removed });
}

/** Takes off the weighing or the waist of a date. */
export async function removeFigure(store, input, now) {
  const date = dayString(input.date);
  const key = { weight: 'health_weights', waist: 'health_waist' }[input.what];
  if (!key || !date) return bad('what is weight or waist; date is YYYY-MM-DD');
  let removed = null;
  await changeValue(store, key, (list = []) => {
    removed = list.find((entry) => entry.date === date) ?? null;
    return list.filter((entry) => entry !== removed);
  }, now.toISOString());
  if (!removed) return bad('Nothing on that date');
  await keepItem(store, { kind: 'figure', name: date }, { path: `dashboard/${key}`, keys: [], value: removed }, now);
  return ok({ removed });
}

export async function inbody(store, input, now) {
  const date = dayString(input.date);
  if (!date || within(input.kg, 30, 300) === null) return bad('An InBody result needs its date (YYYY-MM-DD) and kg');
  const result = Object.fromEntries(['kg', 'bmi', 'fatPercent', 'muscleKg', 'visceral'].filter((key) => typeof input[key] === 'number').map((key) => [key, input[key]]));
  const written = await changeValue(store, 'health_inbody', (list = []) => byDate(list, { date, ...result }), now.toISOString());
  return written ? ok({ date, ...result }) : busy();
}
