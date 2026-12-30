// Claude's writes to the day's figures: water by the prayers, a weighing and a waist.
import { setDayWater, waterHistoryKey } from '@/domain/dailyHistory';
import { isFriday } from '@/domain/day';
import { byDate } from '@/domain/health/byDate';
import { WISH_KEYS } from '@/domain/deviceWishes';
import { addToDay, WATER_GOAL_KEY, waterGoalOf } from '@/domain/water';
import { dayTally, waterPhase } from '@/domain/waterDay';
import { TRIES, bad, changeValue, dayString, giveWay, ok } from './common.js';
import { cairoDay } from '../taskRules.js';

/** Glasses added or taken back, on the day they belong to, the way the Water page counts them. */
export async function water(deps, input, now, wall) {
  const by = input.glasses;
  if (!Number.isInteger(by) || by === 0 || Math.abs(by) > 30) return bad('glasses is a whole number: how many to add, or a negative number to take back');
  const keys = ['hydration_glasses', 'hydration_history', 'daily_history', 'water_fasting', 'system_last_reset_date', 'friday_opt_in', WATER_GOAL_KEY];
  const times = await deps.prayer(cairoDay(now));
  for (let attempt = 1; ; attempt += 1) {
    const docs = await Promise.all(keys.map((key) => deps.store.getAt(`dashboard/${key}`)));
    const [glasses = 0, history = {}, daily = {}, fasting = {}, closed = '', optIns = {}, savedGoal] = docs.map((doc) => doc.fields?.value);
    if (isFriday(wall) && !optIns[wall.toDateString()]) return bad('Friday is not counted unless he includes it on the Water page');
    const phase = waterPhase('owner', times, fasting, wall);
    if (!phase.open && !phase.late) return bad('Water is closed now (he is fasting): it opens at Maghrib');
    const goal = waterGoalOf(savedGoal);
    // A late glass goes to the closed day's history once that day has been filed; until then to the live count.
    const toHistory = phase.late && closed === phase.dayKey;
    const held = toHistory ? history[phase.dayKey] ?? 0 : glasses;
    const before = dayTally({ glasses, history }, phase);
    const after = Math.max(0, Math.min(goal, before + by));
    const next = Math.max(0, held + (after - before));
    const writes = [
      toHistory ? ['hydration_history', addToDay(history, phase.dayKey, next - held)] : ['hydration_glasses', next],
      ['daily_history', setDayWater(daily, waterHistoryKey(phase.dayKey), next)],
    ].map(([key, value]) => ({ path: `dashboard/${key}`, fields: { value, updatedAt: now.toISOString() }, updateTime: docs[keys.indexOf(key)].updateTime }));
    if (await deps.store.commit(writes)) return ok({ day: phase.dayKey, glasses: after, goal });
    if (attempt === TRIES) return bad('The count kept changing while being written: try again');
    await giveWay(attempt);
  }
}

/** A weighing or a waist, one to a date. */
export async function body(store, key, figure, input, now, today) {
  const value = input[figure];
  const date = input.date === undefined ? today : dayString(input.date);
  if (typeof value !== 'number' || value < 30 || value > 300 || !date) return bad(`${figure} is a number; date is YYYY-MM-DD`);
  const path = `dashboard/${key}`;
  for (let attempt = 1; ; attempt += 1) {
    const { fields, updateTime } = await store.getAt(path);
    const next = byDate(fields?.value ?? [], { date, [figure]: value });
    if (await store.commit([{ path, fields: { value: next, updatedAt: now.toISOString() }, updateTime }])) return ok({ date, [figure]: value });
    if (attempt === TRIES) return bad('It kept changing while being written: try again');
    await giveWay(attempt);
  }
}


/** What each of his devices should set: kept with when it was asked, and done once by each (domain/deviceWishes). */
export async function device(store, input, now) {
  const allowed = { theme: ['light', 'dark', 'system'], language: ['ar', 'en'], motion: ['full', 'light', 'auto'] };
  const given = WISH_KEYS.filter((key) => input[key] !== undefined);
  if (!given.length || given.some((key) => (allowed[key] ? !allowed[key].includes(input[key]) : typeof input[key] !== 'boolean'))) {
    return bad('theme is light, dark or system; language ar or en; motion full, light or auto; the rest true or false');
  }
  const at = now.toISOString();
  const written = await changeValue(store, 'device_wishes', (saved) => ({ ...saved, ...Object.fromEntries(given.map((key) => [key, { to: input[key], at }])) }), at);
  return written ? ok({ set: given, note: 'Each device does it when Haus is open on it' }) : bad('It kept changing while being written: try again');
}
