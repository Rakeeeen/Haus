import { describe, expect, it } from 'vitest';
import { daysBetween } from '@/domain/health/days';

describe('days between two dates', () => {
  it('counts across months, either way', () => {
    expect(daysBetween('2026-02-27', '2026-03-02')).toBe(3);
    expect(daysBetween('2026-03-02', '2026-03-02')).toBe(0);
    expect(daysBetween('2026-03-02', '2026-03-01')).toBe(-1);
  });
});
