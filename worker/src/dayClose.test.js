import { describe, expect, it } from 'vitest';
import { closeDays } from './dayClose.js';

const TIMES = { Fajr: '05:00', Maghrib: '17:00', Isha: '18:30' };
const DAY = 'Tue Dec 15 2026';

/** A pretend database that, like Firestore, refuses a commit when something changed since it was read. */
function pretend(docs = {}) {
  const versions = {};
  const store = {
    get: async (path) => docs[path] ?? null,
    getAt: async (path) => ({ fields: docs[path] ?? null, updateTime: path in docs ? String(versions[path] ?? 0) : null }),
    set: async (path, value) => { docs[path] = value; },
    list: async (collection) => Object.keys(docs).filter((p) => p.startsWith(`${collection}/`)).map((p) => ({ id: p.split('/')[1], ...docs[p] })),
    commit: async (writes) => {
      if (writes.some((w) => w.updateTime !== (w.path in docs ? String(versions[w.path] ?? 0) : null))) return false;
      writes.forEach((w) => { docs[w.path] = w.fields; versions[w.path] = (versions[w.path] ?? 0) + 1; });
      return true;
    },
  };
  return { docs, deps: { store, prayer: async () => TIMES } };
}
// Cairo is UTC+2 in December.
const cairo = (hhmm, day = '15') => new Date(`2026-12-${day}T${hhmm}:00+02:00`);
const value = (docs, key) => docs[`dashboard/${key}`]?.value;

describe('the Worker closes the day (SPEC 2.5)', () => {
  it('files the water at Maghrib in Cairo with no device open', async () => {
    const { docs, deps } = pretend({ 'dashboard/hydration_glasses': { value: 9 }, 'dashboard/system_last_reset_date': { value: 'Mon Dec 14 2026' } });
    await closeDays(deps, cairo('16:59'));
    expect(value(docs, 'hydration_glasses')).toBe(9);
    await closeDays(deps, cairo('17:01'));
    expect(value(docs, 'hydration_glasses')).toBe(0);
    expect(value(docs, 'hydration_history')).toEqual({ [DAY]: 9 });
    expect(value(docs, 'system_last_reset_date')).toBe(DAY);
  });

  it('closes once: what a device already closed is left alone', async () => {
    const { docs, deps } = pretend({ 'dashboard/hydration_glasses': { value: 2 }, 'dashboard/system_last_reset_date': { value: DAY } });
    await closeDays(deps, cairo('17:30'));
    expect(value(docs, 'hydration_glasses')).toBe(2);
  });

  it('closes a guest’s day once Cairo’s date has turned', async () => {
    const { docs, deps } = pretend({
      'guest_profiles/g1': { name: 'Sara' }, 'users/g1/data/hydration_glasses': { value: 5 }, 'users/g1/data/system_guest_water_closed': { value: 'Mon Dec 14 2026' },
    });
    await closeDays(deps, cairo('00:02', '16'));
    expect(docs['users/g1/data/hydration_history'].value).toEqual({ [DAY]: 5 });
    expect(docs['users/g1/data/hydration_glasses'].value).toBe(0);
  });

  it('tries again when something was written while it was closing', async () => {
    const { docs, deps } = pretend({ 'dashboard/hydration_glasses': { value: 3 } });
    const commit = deps.store.commit;
    deps.store.commit = async () => false;
    await closeDays(deps, cairo('17:01'));
    expect(value(docs, 'hydration_glasses')).toBe(3);
    deps.store.commit = commit;
    await closeDays(deps, cairo('17:02'));
    expect(value(docs, 'hydration_history')).toEqual({ [DAY]: 3 });
  });

  it('closes nothing on guessed prayer times', async () => {
    const { docs, deps } = pretend({ 'dashboard/hydration_glasses': { value: 4 } });
    deps.prayer = async () => { throw new Error('no answer'); };
    await closeDays(deps, cairo('23:00'));
    expect(value(docs, 'hydration_glasses')).toBe(4);
  });
});
