import { describe, it, expect } from 'vitest';
import { archivedDayKey, applyLateGlass, waterWeek } from '@/domain/water';

const times = { Fajr: '04:24', Maghrib: '18:30' };

describe('archivedDayKey', () => {
  it('is today from Maghrib until midnight', () => {
    expect(archivedDayKey(times, new Date('2026-09-10T20:00:00'))).toBe(new Date('2026-09-10T12:00:00').toDateString());
  });
  it('is yesterday after midnight, before the next Maghrib', () => {
    expect(archivedDayKey(times, new Date('2026-09-11T01:30:00'))).toBe(new Date('2026-09-10T12:00:00').toDateString());
  });
});

describe('applyLateGlass', () => {
  const key = 'Thu Sep 10 2026';

  it('adds to the archived day once the reset has run', () => {
    const next = applyLateGlass({ glasses: 0, history: { [key]: 9 } }, key, key);
    expect(next.history[key]).toBe(10);
    expect(next.glasses).toBe(0);
  });

  it('starts the day at 1 when nothing was archived (a day with no glasses)', () => {
    expect(applyLateGlass({ glasses: 0, history: {} }, key, key).history[key]).toBe(1);
  });

  it('goes on the live counter while the reset is still pending', () => {
    const next = applyLateGlass({ glasses: 9, history: {} }, 'Wed Sep 09 2026', key);
    expect(next.glasses).toBe(10);
    expect(next.history).toEqual({});
  });

  it('does not mutate its input', () => {
    const history = { [key]: 3 };
    applyLateGlass({ glasses: 0, history }, key, key);
    expect(history[key]).toBe(3);
  });
});

describe('waterWeek', () => {
  const day = (n: number, month = 10) => new Date(2026, month, n).toDateString();

  it('runs Saturday to Friday, each day in its place, the days ahead empty', () => {
    const today = day(24); // a Tuesday
    const week = waterWeek({ [day(20)]: 9, [day(23)]: 12, [today]: 1, [day(25)]: 4 }, today, 5);
    expect(week.map((d) => d.date.getDate())).toEqual([21, 22, 23, 24, 25, 26, 27]);
    expect(week.map((d) => d.glasses)).toEqual([0, 0, 12, 5, 0, 0, 0]);
    expect(week.map((d) => d.current)).toEqual([false, false, false, true, false, false, false]);
    expect(week.map((d) => d.ahead)).toEqual([false, false, false, false, true, true, true]);
  });

  it('starts bare on a Saturday, and ends full on a Friday', () => {
    const saturday = waterWeek({ [day(27)]: 12 }, day(28), 2);
    expect(saturday.map((d) => d.glasses)).toEqual([2, 0, 0, 0, 0, 0, 0]);
    expect(waterWeek({}, day(27), 3)[6]).toMatchObject({ current: true, glasses: 3, ahead: false });
  });
});
