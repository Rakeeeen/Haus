import { describe, expect, it } from 'vitest';
import { markFasting } from '@/domain/fasting';
import { foodDay, mealAt } from '@/domain/health/foodDay';
import { mealsShown } from '@/domain/health/log';

const times = { Fajr: '05:20', Maghrib: '17:00' } as Parameters<typeof foodDay>[0];
const at = (date: number, hour: number) => new Date(2026, 11, date, hour);
const fastOn = (date: number) => markFasting({ ramadan: false }, true, at(date, 12));

describe('the food day', () => {
  it('turns at Fajr, fasted or not', () => {
    expect(foodDay(times, {}, at(29, 4))).toMatchObject({ key: '2026-12-28', beforeFajr: true });
    expect(foodDay(times, {}, at(29, 8))).toMatchObject({ key: '2026-12-29', beforeFajr: false });
    expect(foodDay(times, fastOn(29), at(29, 12))).toMatchObject({ key: '2026-12-29', fasting: true });
    expect(foodDay(times, fastOn(29), at(30, 3))).toMatchObject({ key: '2026-12-29', fasting: true });
  });

  it('names the meal of the hour', () => {
    expect(mealAt(times, fastOn(29), at(29, 3))).toBe('suhoor');
    expect(mealAt(times, fastOn(29), at(30, 3))).toBe('dinner');
    expect(mealAt(times, fastOn(29), at(29, 18))).toBe('breakfast');
    expect(mealAt(times, fastOn(29), at(29, 22))).toBe('dinner');
    expect([8, 14, 17, 22, 2].map((hour) => mealAt(times, {}, at(26, hour)))).toEqual(['breakfast', 'lunch', 'snacks', 'dinner', 'dinner']);
  });
});

describe('the meals of a day', () => {
  const none = { items: [] };

  it('puts suhoor on the day before a fast, not on the fasted day itself', () => {
    expect(mealsShown(none, false, true)).toEqual(['breakfast', 'lunch', 'dinner', 'snacks', 'suhoor']);
    expect(mealsShown(none, true, false)).toEqual(['breakfast', 'dinner', 'snacks']);
    // Ramadan: a fasted day with another after it.
    expect(mealsShown(none, true, true)).toEqual(['breakfast', 'dinner', 'snacks', 'suhoor']);
  });
});
