import { describe, expect, it } from 'vitest';
import { fajrDay } from '@/domain/bodyDay';
import { dateKey } from '@/domain/health/log';

const times = { Fajr: '05:10' };

// SPEC 2.2: sleep, steps, weight and the daily record turn at Fajr, like the food.
describe('the day that turns at Fajr', () => {
  it('is still yesterday before Fajr, whatever the clock hour', () => {
    expect(dateKey(fajrDay(times, new Date(2026, 10, 9, 4, 30)))).toBe('2026-11-08');
    expect(dateKey(fajrDay(times, new Date(2026, 10, 9, 0, 10)))).toBe('2026-11-08');
  });
  it('is today from Fajr on, a summer Fajr before four included', () => {
    expect(dateKey(fajrDay(times, new Date(2026, 10, 9, 5, 10)))).toBe('2026-11-09');
    expect(dateKey(fajrDay({ Fajr: '03:10' }, new Date(2026, 5, 9, 3, 30)))).toBe('2026-06-09');
  });
});
