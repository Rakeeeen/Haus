import { describe, expect, it } from 'vitest';
import { dayOf, MAX_STEPS_A_DAY, sinceDay, stepEntries, stepsThatFit } from '@/domain/stepLog';

describe('the step log\'s budget', () => {
  it('never lets a day pass its ceiling', () => {
    expect(stepsThatFit(5, 0)).toBe(5);
    expect(stepsThatFit(50, MAX_STEPS_A_DAY - 10)).toBe(10);
    expect(stepsThatFit(5, MAX_STEPS_A_DAY)).toBe(0);
  });

  it('reads the last seven days', () => {
    const now = new Date(2026, 10, 28, 12);
    expect(dayOf(now)).toBe('2026-11-28');
    expect(sinceDay(now)).toBe('2026-11-22');
  });

  it('turns day documents into lines', () => {
    expect(stepEntries([{ uid: 'u', name: 'N', day: '2026-11-28', lines: [{ at: 'a', text: 'Opened Water' }] }]))
      .toEqual([{ id: 'u_2026-11-28_0', uid: 'u', name: 'N', type: 'step', text: 'Opened Water', at: 'a' }]);
  });
});
