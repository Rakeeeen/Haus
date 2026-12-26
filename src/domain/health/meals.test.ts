import { describe, expect, it } from 'vitest';
import { usualMeal } from '@/domain/health/meals';
import type { Entry, MonthLog } from '@/domain/health/types';

const item = (name: string, grams: number): Entry => ({ id: `${name}-${grams}`, meal: 'breakfast', name, grams, kcal: grams * 2 });
const days: MonthLog = {
  '2026-03-01': { items: [item('البيض', 100), item('العيش', 50)] },
  '2026-03-02': { items: [item('البيض', 150), item('جبنة', 30)] },
  '2026-03-03': { items: [item('البيضة', 1), item('العيش', 70)] },
  '2026-03-04': { items: [item('البيض', 120)] },
  '2026-03-05': { items: [item('فول', 200)] },
};

describe('the usual meal', () => {
  it('is what was there on half the days, as it was last eaten', () => {
    expect(usualMeal([days], 'breakfast', '2026-03-05').map((e) => [e.name, e.grams])).toEqual([['البيض', 120], ['العيش', 70]]);
  });
  it('says nothing before three days of the meal', () => {
    expect(usualMeal([days], 'breakfast', '2026-03-03')).toEqual([]);
    expect(usualMeal([days], 'dinner', '2026-03-06')).toEqual([]);
  });
});
