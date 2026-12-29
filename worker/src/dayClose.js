// Closing the day with no device open (SPEC 2.5): the same steps a device runs (src/domain/dayCloses.ts), on the minute.
// Worked out in Cairo's wall-clock time, since the Worker's own clock is UTC.
import { isDayClosed } from '@/domain/dayCloseOut';
import { closesDue } from '@/domain/dayCloses';
import { cairoDay, cairoWall } from './taskRules.js';

const STATE = 'worker_state/day_close';

/** Runs one close on what is saved under `prefix`; false if something was written meanwhile (tried again next minute). */
async function run(store, prefix, close) {
  const docs = await Promise.all(close.keys.map((key) => store.getAt(prefix + key)));
  const saved = Object.fromEntries(close.keys.map((key, i) => [key, docs[i].fields?.value]));
  if (isDayClosed(saved[close.marker] || '', close.day)) return true;
  const changes = close.compute(saved);
  if (!changes) return true;
  const updatedAt = new Date().toISOString();
  return store.commit(Object.entries(changes).map(([key, value]) => ({
    path: prefix + key, fields: { value, updatedAt }, updateTime: docs[close.keys.indexOf(key)].updateTime,
  })));
}

/** Today's prayer times, asked once a day; yesterday's (a minute or two off) if there is no answer. Never a guess. */
async function prayerTimes(deps, state, now) {
  const date = cairoDay(now);
  if (state.prayer?.date === date) return state.prayer.times;
  try {
    state.prayer = { date, times: await deps.prayer(date) };
  } catch (error) {
    console.warn('No prayer times:', error.message);
  }
  return state.prayer?.times ?? null;
}

/** Hamed's day and each guest's, whatever of it is due and not yet done. */
export async function closeDays(deps, now = new Date()) {
  const state = (await deps.store.get(STATE)) ?? {};
  const before = JSON.stringify(state);
  const times = await prayerTimes(deps, state, now);
  if (!times) return;
  const wall = cairoWall(now);
  const done = (state.done ??= {});

  for (const close of closesDue('owner', times, wall)) {
    const key = `owner ${close.marker}`;
    if (done[key] !== close.day && await run(deps.store, 'dashboard/', close)) done[key] = close.day;
  }

  const guests = closesDue('guest', times, wall).filter((close) => done[`guests ${close.marker}`] !== close.day);
  if (guests.length) {
    const profiles = await deps.store.list('guest_profiles');
    for (const close of guests) {
      let all = true;
      for (const { id } of profiles) all = (await run(deps.store, `users/${id}/data/`, close)) && all;
      if (all) done[`guests ${close.marker}`] = close.day;
    }
  }

  if (JSON.stringify(state) !== before) await deps.store.set(STATE, state);
}
