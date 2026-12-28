import { describe, expect, it } from 'vitest';
import { fastsOn, isRamadan, markFasting, nextRamadan } from '@/domain/fasting';

const day = (month: number, date: number, year = 2027) => new Date(year, month - 1, date, 12);

describe('fasting', () => {
  it('knows Ramadan by the Hijri calendar', () => {
    expect(isRamadan(day(2, 7))).toBe(false);
    expect(isRamadan(day(2, 8))).toBe(true);
    expect(isRamadan(day(3, 9))).toBe(false);
    expect(nextRamadan(0, day(12, 24, 2026)).toDateString()).toBe(day(2, 8).toDateString());
  });

  it('starts Ramadan when Egypt does, a day after or before the calculated calendar', () => {
    expect(isRamadan(day(2, 8), -1)).toBe(false);
    expect(isRamadan(day(2, 9), -1)).toBe(true);
    expect(isRamadan(day(2, 7), 1)).toBe(true);
    expect(fastsOn({ hijriShift: -1 }, day(2, 8))).toBe(false);
    expect(nextRamadan(-1, day(12, 24, 2026)).toDateString()).toBe(day(2, 9).toDateString());
  });

  it('fasts Ramadan by itself until that is switched off', () => {
    expect(fastsOn({}, day(2, 10))).toBe(true);
    expect(fastsOn({ ramadan: false }, day(2, 10))).toBe(false);
    expect(fastsOn({}, day(12, 24, 2026))).toBe(false);
  });

  it('takes the day’s own answer over the calendar, keeping the last few', () => {
    expect(fastsOn(markFasting({}, false, day(2, 10)), day(2, 10))).toBe(false);
    expect(fastsOn(markFasting({}, true, day(1, 1)), day(1, 1))).toBe(true);
    const many = [1, 2, 3, 4, 5].reduce((f, date) => markFasting(f, true, day(1, date)), {});
    expect(Object.keys((many as { days: object }).days)).toEqual([day(1, 5), day(1, 4), day(1, 3)].map((d) => d.toDateString()));
  });
});
