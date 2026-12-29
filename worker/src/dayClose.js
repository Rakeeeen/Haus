// Closing the day with no device open (SPEC 2.5): the same steps a device runs (src/domain/dayCloses.ts), on the minute.
// Worked out in Cairo's wall-clock time, since the Worker's own clock is UTC.
import { isDayClosed } from '@/domain/dayCloseOut';
import { closesDue } from '@/domain/dayCloses';
import { cairoDay, cairoWall } from './taskRules.js';

const STATE = 'worker_state/day_close';

/**
 * Cloudflare's free plan lets one run ask only so much (50 requests, shared with the calendar and the watch), so each
 * person costs two (one read of everything, one write), and only so many people are closed in one minute.
 */
const PEOPLE_A_MINUTE = 5;

/**
 * Runs `closes` on what is saved under `prefix`, one after the other, and writes what they changed together; false if
 * something was written meanwhile (tried again next minute).
 */
async function closeFor(store, prefix, closes) {
  const keys = [...new Set(closes.flatMap((close) => close.keys))];
  const docs = await store.getMany(keys.map((key) => prefix + key));
  const saved = Object.fromEntries(keys.map((key, i) => [key, docs[i].fields?.value]));
  const changed = new Set();
  for (const close of closes) {
    if (isDayClosed(saved[close.marker] || '', close.day)) continue;
    for (const [key, value] of Object.entries(close.compute(saved) ?? {})) { saved[key] = value; changed.add(key); }
  }
  if (!changed.size) return true;
  const updatedAt = new Date().toISOString();
  return store.commit([...changed].map((key) => ({
    path: prefix + key, fields: { value: saved[key], updatedAt }, updateTime: docs[keys.indexOf(key)].updateTime,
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
  /** Of `closes`, those this person has not had yet. */
  const waiting = (who, closes) => closes.filter((close) => done[`${who} ${close.marker}`] !== close.day);
  const closePerson = async (who, prefix, closes) => {
    if (await closeFor(deps.store, prefix, closes)) closes.forEach((close) => { done[`${who} ${close.marker}`] = close.day; });
  };

  const mine = waiting('owner', closesDue('owner', times, wall));
  if (mine.length) await closePerson('owner', 'dashboard/', mine);

  const guests = closesDue('guest', times, wall);
  const all = guests.map((close) => `${close.marker} ${close.day}`).join();
  if (state.guests !== all) {
    const left = (await deps.store.list('guest_profiles')).map(({ id }) => ({ id, closes: waiting(id, guests) })).filter((one) => one.closes.length);
    for (const { id, closes } of left.slice(0, PEOPLE_A_MINUTE)) await closePerson(id, `users/${id}/data/`, closes);
    // Everyone has had these: the list of guests is not read again until something else is due.
    if (!left.some(({ id }) => waiting(id, guests).length)) state.guests = all;
  }

  if (JSON.stringify(state) !== before) await deps.store.set(STATE, state);
}
