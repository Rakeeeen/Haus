import { describe, expect, it } from 'vitest';
import { countToday, lastDays } from '@/domain/guests/days';

const now = new Date(2026, 11, 15, 11);
const at = (day: number) => new Date(2026, 11, day, 9).toISOString();
const key = (day: number) => new Date(2026, 11, day).toDateString();

describe('countToday', () => {
  it('is what was written today, and nothing from an earlier day', () => {
    expect(countToday({ value: 5, updatedAt: at(15) }, now)).toBe(5);
    expect(countToday({ value: 5, updatedAt: at(14) }, now)).toBe(0);
    expect(countToday(undefined, now)).toBe(0);
  });
});

describe('lastDays', () => {
  it('lists the days oldest first, with the count still standing on its own day', () => {
    expect(lastDays({ [key(13)]: 8 }, { value: 3, at: at(14) }, 3, now).map((d) => [d.day.getDate(), d.value])).toEqual([[13, 8], [14, 3], [15, 0]]);
    expect(lastDays({ [key(15)]: 2 }, { value: 6, at: at(15) }, 1, now)[0].value).toBe(6);
  });
});
