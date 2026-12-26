import { describe, expect, it } from 'vitest';
import { asleepOn, beatSeconds, dayFill, dayShares, fatGrams, foodShare, hoursAndMinutes, mainNight } from '@/domain/health/body';
import type { Watch } from '@/domain/health/watch';

const at = (day: number, hour: number) => new Date(2026, 11, day, hour).toISOString();
const watch: Watch = {
  readAt: at(26, 18), days: {},
  nights: [{ start: at(26, 3), end: at(26, 10), asleep: 330, stages: [] }, { start: at(26, 14), end: at(26, 15), asleep: 60, stages: [] }, { start: at(24, 23), end: at(25, 9), asleep: 580, stages: [] }],
};

describe('the day as a whole', () => {
  it('fills food to the budget and empties it past it', () => {
    expect([foodShare(875, 1750), foodShare(1750, 1750), foodShare(2625, 1750), foodShare(5000, 1750)]).toEqual([0.5, 1, 0.5, 0]);
  });

  it('says what a gap in calories comes to in fat', () => {
    expect([fatGrams(2700, 1930), fatGrams(2000, 2770)]).toEqual([100, -100]);
  });

  it('weighs food, sleep, steps and water alike', () => {
    const shares = dayShares({ eaten: 1750, budget: 1750, asleep: 240, sleepGoal: 480, steps: 4000, stepGoal: 8000, glasses: 12, glassGoal: 12 });
    expect(shares).toEqual({ food: 1, sleep: 0.5, move: 0.5, water: 1 });
    expect(dayFill(shares)).toBe(0.75);
  });
});

describe('the watch', () => {
  it('counts a night and its nap on the day they ended', () => {
    expect(asleepOn(watch, '2026-12-26')).toBe(390);
    expect(mainNight(watch, '2026-12-26')?.asleep).toBe(330);
    expect(asleepOn(null, '2026-12-26')).toBe(0);
  });

  it('beats no faster or slower than a heart can', () => {
    expect([beatSeconds(60), beatSeconds(10), beatSeconds(600)]).toEqual([1, 1.5, 1 / 3]);
    expect(hoursAndMinutes(334)).toEqual({ h: 5, m: 34 });
  });
});
