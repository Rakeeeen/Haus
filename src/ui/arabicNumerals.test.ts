import { describe, expect, it } from 'vitest';
import { drawsNumerals, numeralStarts, numeralsWidth, numeralWidth, starPoints } from '@/ui/arabicNumerals';

describe('arabicNumerals', () => {
  it('sets the digits in Arabic only', () => {
    expect(drawsNumerals('ar')).toBe(true);
    expect(drawsNumerals('en')).toBe(false);
  });

  it('gives the star sixteen corners, its points at the full reach', () => {
    const corners = starPoints(0, 0, 10).split(' ').map((p) => p.split(',').map(Number));
    expect(corners).toHaveLength(16);
    expect(Math.hypot(corners[0][0], corners[0][1])).toBeCloseTo(10);
    expect(Math.hypot(corners[1][0], corners[1][1])).toBeLessThan(10);
  });

  it('sets digits at their own widths, side by side', () => {
    expect(numeralWidth('1', 74)).toBeLessThan(numeralWidth('3', 74));
    const starts = numeralStarts('103', 74, 5);
    expect(starts[0]).toBe(5);
    expect(starts[2]).toBeCloseTo(5 + numeralWidth('1', 74) + numeralWidth('0', 74));
    expect(numeralsWidth('103', 74)).toBeCloseTo(starts[2] - 5 + numeralWidth('3', 74));
  });
});
