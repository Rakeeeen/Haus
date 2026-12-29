import { describe, expect, it } from 'vitest';
import { historyKey, raiseDay, setDayWater, waterHistoryKey } from '@/domain/dailyHistory';

describe('the daily history', () => {
  // SPEC 4.15: the UTC date filed an hour after midnight in Egypt under the day before.
  it('keys a day by this device’s date, at any hour', () => {
    expect(historyKey(new Date(2026, 10, 9, 0, 30))).toBe('2026-11-09');
    expect(historyKey(new Date(2026, 10, 9, 23, 30))).toBe('2026-11-09');
    expect(waterHistoryKey(new Date(2026, 10, 9).toDateString())).toBe('2026-11-09');
  });
  it('raises a day as its numbers grow', () => {
    expect(raiseDay({}, '2026-11-09', { water: 3 })['2026-11-09']).toEqual({ water: 3, focus: 0, workout: 0 });
  });
  // SPEC 4.14: a glass taken back stayed in the record.
  it('takes the water down with a glass taken back, leaving the rest of the day', () => {
    const history = { '2026-11-09': { water: 5, focus: 40, workout: 0 } };
    expect(setDayWater(history, '2026-11-09', 4)['2026-11-09']).toEqual({ water: 4, focus: 40, workout: 0 });
    expect(setDayWater({}, '2026-11-09', 0)).toEqual({});
  });
});
