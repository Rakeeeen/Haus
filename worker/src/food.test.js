import { describe, expect, it } from 'vitest';
import { foodDayNow, foodRequest, hasFoodKey } from './food.js';

/** A pretend store of dashboard values. */
function pretend(docs = {}) {
  return {
    docs,
    getAt: async (path) => ({ fields: docs[path] ?? null, updateTime: docs[path] ? '1' : null }),
    setIf: async (path, value) => { docs[path] = value; return true; },
  };
}
const prayers = async () => ({ json: async () => ({ data: { timings: { Fajr: '05:15' } } }) });
const NOON = new Date('2026-12-28T10:00:00Z');
const ask = (store, input, now = NOON) => foodRequest(store, input, now, prayers);
const month = 'dashboard/health_month_2026_12';

describe('what Claude writes', () => {
  it('turns the day at Fajr, in Cairo', async () => {
    expect(await foodDayNow(new Date('2026-12-28T01:00:00Z'), prayers)).toBe('2026-12-27');
    expect(await foodDayNow(new Date('2026-12-28T04:00:00Z'), prayers)).toBe('2026-12-28');
  });

  it('saves a food, one of each name, and logs it by its saved calories', async () => {
    const store = pretend();
    await ask(store, { action: 'save', name: 'رز', kcal100: 130 });
    const answer = await ask(store, { action: 'log', name: 'رز', grams: 200, meal: 'lunch' });
    expect(answer.body).toMatchObject({ day: '2026-12-28', dayTotal: 260, added: { kcal: 260, meal: 'lunch', by: 'claude' } });
    expect(store.docs['dashboard/health_foods'].value).toHaveLength(1);
  });

  it('writes nothing it cannot count', async () => {
    const store = pretend();
    expect((await ask(store, { action: 'log', name: 'كشري', meal: 'lunch' })).status).toBe(400);
    expect(store.docs[month]).toBeUndefined();
  });

  it('takes back only what it wrote', async () => {
    const own = { id: 'x', meal: 'lunch', name: 'عيش', grams: 70, kcal: 189 };
    const store = pretend({ [month]: { value: { '2026-12-28': { items: [own] } } } });
    await ask(store, { action: 'log', name: 'موز', kcal: 100, meal: 'snacks' });
    await ask(store, { action: 'undo' });
    expect(store.docs[month].value['2026-12-28'].items).toEqual([own]);
    expect((await ask(store, { action: 'undo' })).status).toBe(400);
  });

  it('marks a fast for tomorrow by that day’s name', async () => {
    const store = pretend();
    await ask(store, { action: 'fast', day: 'tomorrow', on: true });
    expect(store.docs['dashboard/water_fasting'].value.days).toEqual({ 'Tue Dec 29 2026': true });
  });

  it('lets in only the key, and only a long one', async () => {
    const key = 'k'.repeat(40);
    expect(await hasFoodKey(`Bearer ${key}`, key)).toBe(true);
    expect(await hasFoodKey('Bearer nope', key)).toBe(false);
    expect(await hasFoodKey('Bearer short', 'short')).toBe(false);
  });
});
