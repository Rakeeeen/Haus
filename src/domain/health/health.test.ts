import { describe, expect, it } from 'vitest';
import { entryOf, kcalFor, saveFood, searchFoods, eatenCounts } from '@/domain/health/foods';
import { addEntries, copiedMeal, dayOf, kcalOf, mealTotals, mealAt, monthKeyOf, removeEntry, replaceEntry, resized, shiftDay, streakOf, todayKey } from '@/domain/health/log';
import type { Food, MonthLog } from '@/domain/health/types';

const rice: Food = { id: 'rice', name: 'الرز الأبيض', kcal100: 100 };
const bar: Food = { id: 'bar', name: 'Elit Chocolate', kcal100: null, perServing: 21 };

describe('foods', () => {
  it('counts calories by weight, or by the serving', () => {
    expect(kcalFor(rice, 150)).toBe(150);
    expect(kcalFor(bar, 2)).toBe(42);
    expect(entryOf(bar, 1, 'snacks', 'e1')).toEqual({ id: 'e1', meal: 'snacks', name: 'Elit Chocolate', grams: null, servings: 1, kcal: 21 });
  });

  it('keeps one food of a name, whatever the spelling marks', () => {
    expect(saveFood([rice], { id: 'new', name: 'الرز الابيض', kcal100: 130 }).map((f) => f.id)).toEqual(['new']);
  });

  it('finds by part of a name, the most eaten first', () => {
    const month: MonthLog = { '2026-12-01': { items: [entryOf(rice, 100, 'lunch', 'a')] } };
    expect(searchFoods([bar, rice], '', eatenCounts([month])).map((f) => f.id)).toEqual(['rice', 'bar']);
    expect(searchFoods([bar, rice], 'ابيض', new Map()).map((f) => f.id)).toEqual(['rice']);
  });
});

describe('a day', () => {
  const month = addEntries({}, '2026-12-26', [entryOf(rice, 200, 'lunch', 'a'), entryOf(bar, 1, 'snacks', 'b')]);

  it('adds up its meals, and loses what is removed', () => {
    expect(kcalOf(dayOf(month, '2026-12-26').items)).toBe(221);
    expect(mealTotals(dayOf(month, '2026-12-26'))).toEqual({ breakfast: 0, lunch: 200, dinner: 0, snacks: 21 });
    expect(dayOf(removeEntry(month, '2026-12-26', 'a'), '2026-12-26').items).toHaveLength(1);
  });

  it('changes an entry’s weight, and its calories with it', () => {
    const [entry] = dayOf(month, '2026-12-26').items;
    expect(resized(entry, 300).kcal).toBe(300);
    expect(dayOf(replaceEntry(month, '2026-12-26', resized(entry, 50)), '2026-12-26').items[0]).toMatchObject({ grams: 50, kcal: 50 });
    expect(resized(entryOf(bar, 1, 'snacks', 'b'), 3)).toMatchObject({ servings: 3, kcal: 63 });
  });

  it('starts adding on the meal of the hour', () => {
    expect([8, 13, 17, 22, 2].map((hour) => mealAt(new Date(2026, 11, 26, hour)))).toEqual(['breakfast', 'lunch', 'snacks', 'dinner', 'dinner']);
  });

  it('copies a meal under new ids', () => {
    expect(copiedMeal(dayOf(month, '2026-12-26'), 'lunch', () => 'z')).toEqual([{ ...entryOf(rice, 200, 'lunch', 'a'), id: 'z' }]);
  });

  it('rolls at four in the morning and is saved by the month', () => {
    expect(todayKey(new Date(2026, 11, 27, 3, 30))).toBe('2026-12-26');
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
    expect(monthKeyOf('2026-12-26')).toBe('health_month_2026_12');
  });

  it('counts a streak of closed days across months, today still open not breaking it', () => {
    const done = { '2026-12-30': true, '2026-12-31': true, '2027-01-01': true };
    expect(streakOf(done, '2027-01-02')).toBe(3);
    expect(streakOf(done, '2027-01-03')).toBe(0);
  });
});
