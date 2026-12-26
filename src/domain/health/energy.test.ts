import { describe, expect, it } from 'vitest';
import { realBurn } from '@/domain/health/energy';
import { shiftDay } from '@/domain/health/log';
import { recipeFood } from '@/domain/health/recipe';

const TODAY = '2026-03-29';
const every = (kcal: number) => () => kcal;
const weights = (first: number, last: number) => [{ date: shiftDay(TODAY, -30), kg: first }, { date: TODAY, kg: last }];

describe('what he really burns', () => {
  it('is what he ate, plus what came off him, from a weighing a month', () => {
    // 1.5 kg down in thirty days is 385 calories a day more than the 2000 eaten.
    expect(realBurn(every(2000), weights(90, 88.5), TODAY)).toEqual({ ready: true, burn: 2390, perWeek: -0.4, days: 30, budget: 1890 });
  });
  it('waits for ten closed days and two weighings three weeks apart, the newer one fresh', () => {
    expect(realBurn((day) => (day >= shiftDay(TODAY, -4) ? 2000 : undefined), weights(90, 89), TODAY)).toEqual({ ready: false, moreDays: 6, weighAgain: false });
    expect(realBurn(every(2000), [{ date: TODAY, kg: 90 }], TODAY)).toEqual({ ready: false, moreDays: 0, weighAgain: true });
    expect(realBurn(every(2000), [{ date: shiftDay(TODAY, -55), kg: 91 }, { date: shiftDay(TODAY, -45), kg: 90 }], TODAY)).toMatchObject({ ready: false, weighAgain: true });
  });
  it('never sets the target under its floor', () => {
    expect(realBurn(every(1500), weights(90, 90), TODAY)).toMatchObject({ burn: 1500, budget: 1500 });
  });
});

describe('a home recipe', () => {
  const parts = [{ name: 'أرز', grams: 200, kcal100: 360 }, { name: 'زيت', grams: 20, kcal100: 900 }];
  it('takes its calories over what the pot weighs cooked', () => {
    expect(recipeFood('r', ' رز بالزيت ', parts, 600)).toMatchObject({ name: 'رز بالزيت', kcal100: 150, cooked: 600 });
  });
  it('and over what went in when that was not weighed', () => {
    expect(recipeFood('r', 'رز', parts).kcal100).toBe(409);
  });
});
