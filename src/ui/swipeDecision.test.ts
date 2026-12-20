import { describe, it, expect } from 'vitest';
import { velocityOf } from '@/ui/swipeDecision';

describe('velocityOf', () => {
  it('is distance over time for the last moments, leftward positive', () => {
    expect(velocityOf([[0, 10], [50, 10], [100, 10]], 100)).toBeCloseTo(0.4, 1);
  });
  it('ignores older steps and is negative when the hand comes back', () => {
    expect(velocityOf([[0, 50], [190, -10], [200, -10]], 200)).toBeLessThan(0);
  });
  it('is 0 with nothing recent', () => {
    expect(velocityOf([[0, 10]], 500)).toBe(0);
    expect(velocityOf([], 0)).toBe(0);
  });
});
