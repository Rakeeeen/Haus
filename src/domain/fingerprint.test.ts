import { describe, expect, it } from 'vitest';
import { fullFocus, monthRings, monthTip, reach } from '@/domain/fingerprint';

describe('reach', () => {
  it('keeps an empty day off the centre and a full day at the edge', () => {
    expect(reach(0, 12)).toBeCloseTo(0.16);
    expect(reach(12, 12)).toBe(1);
    expect(reach(20, 12)).toBe(1);
    expect(reach(5, 0)).toBeCloseTo(0.16);
  });

  it('puts a half day well under half way', () => {
    expect(reach(6, 12)).toBeLessThan(0.5);
  });
});

describe('monthRings', () => {
  it('draws a closed line with one curve per day of the month', () => {
    const rings = monthRings('2026-02', {}, 0, 36, 30);
    expect(rings.water.match(/Q/g)).toHaveLength(28);
    expect(rings.water.endsWith('Z')).toBe(true);
  });

  it('gives different months different shapes, and measures focus against the year', () => {
    const days = { '2026-11-01': { water: 12, focus: 50 } };
    expect(monthRings('2026-11', days, 200, 36, 30)).not.toEqual(monthRings('2026-11', {}, 200, 36, 30));
    expect(fullFocus([{ water: 1, focus: 50 }, { water: 2, focus: 200 }])).toBe(200);
  });
});

describe('monthTip', () => {
  it('says which shape is which, with the daily averages', () => {
    expect(monthTip({ a: { water: 4, focus: 30 }, b: { water: 8, focus: 50 } })).toBe('Grey: water, 6 glasses a day · Purple: focus, 40 min a day');
  });
});
