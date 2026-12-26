import { describe, expect, it } from 'vitest';
import { nextStepGoal } from '@/domain/health/stepGoal';

const TODAY = '2026-03-20';
const every = (n: number) => () => n;

describe('the step goal', () => {
  it('goes up by five hundred after a week of meeting it, never past ten thousand', () => {
    expect(nextStepGoal(every(8200), 8000, TODAY)).toEqual({ goal: 8500, way: 'up' });
    expect(nextStepGoal(every(12000), 10000, TODAY)).toBeNull();
  });
  it('comes within reach when it is far off', () => {
    expect(nextStepGoal(every(3100), 8000, TODAY)).toEqual({ goal: 4000, way: 'down' });
  });
  it('stays while he is near it, or before five days are counted', () => {
    expect(nextStepGoal(every(6000), 8000, TODAY)).toBeNull();
    expect(nextStepGoal((day) => (day >= '2026-03-17' ? 9000 : 0), 8000, TODAY)).toBeNull();
  });
});
