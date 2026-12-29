import { describe, expect, it } from 'vitest';
import { closedGap, lastDays, nightOf, onTime, sleepDays, stageShares, walkMinutes, weakestOf } from '@/domain/health/reading';
import type { Watch } from '@/domain/health/watch';

const at = (day: number, hour: number) => new Date(2026, 11, day, hour).toISOString();
const watch: Watch = {
  readAt: at(26, 18), days: {},
  nights: [
    { start: at(25, 23), end: at(26, 7), asleep: 450, stages: [{ type: 'LIGHT', minutes: 270 }, { type: 'DEEP', minutes: 96 }, { type: 'REM', minutes: 48 }, { type: 'AWAKE', minutes: 66 }] },
    { start: at(24, 10), end: at(24, 15), asleep: 280, stages: [] },
  ],
};

describe('reading the day', () => {
  it('names what is shortest, and what a walk takes', () => {
    expect(weakestOf({ food: 0.5, sleep: 0.9, move: 0.2, water: 0.4 })).toBe('move');
    expect([walkMinutes(6903), walkMinutes(-5)]).toEqual([70, 0]);
  });

  it('takes his night from the calendar, or nine to Fajr, and tells whether a day’s sleep fell in it', () => {
    const block = (title: string, start: string, end: string) => ({ id: start, title, start, end });
    const calendar = [block('Sleep', '2026-12-26T22:00:00', '2026-12-27T04:00:00'), block('مذاكرة', '2026-12-26T01:00:00', '2026-12-26T09:00:00')];
    expect(nightOf(null, calendar, '2026-12-20', '05:00')).toMatchObject({ start: 22, end: 4 });
    const night = nightOf(null, [], '2026-12-26', '05:00');
    expect([night.from, night.to]).toEqual([3 / 24, 11 / 24]);
    const [today, , before] = sleepDays(watch, '2026-12-26', 3);
    expect([onTime(today, night), onTime(before, night)]).toEqual([true, false]);
  });

  it('says whether each stage is what a night usually holds', () => {
    expect(stageShares(watch.nights[0]).map((s) => [s.type, s.percent, s.verdict])).toEqual([['DEEP', 20, 'ok'], ['REM', 10, 'low'], ['LIGHT', 56, null], ['AWAKE', 14, 'high']]);
    expect(stageShares(watch.nights[1])).toEqual([]);
  });

  it('adds up the gap over closed days only', () => {
    const week: Watch = { ...watch, days: { '2026-12-26': { burn: 2700 }, '2026-12-25': { burn: 2700 }, '2026-12-24': { burn: 2700 } } };
    expect(closedGap(week, { '2026-12-25': true, '2026-12-24': true }, '2026-12-26', (day) => (day === '2026-12-24' ? 0 : 1930))).toEqual({ days: 1, grams: 100 });
  });

  it('lists the days up to today', () => {
    expect(lastDays('2026-12-26', 3, (day) => day.slice(8))).toEqual([{ day: '2026-12-24', value: '24' }, { day: '2026-12-25', value: '25' }, { day: '2026-12-26', value: '26' }]);
  });
});
