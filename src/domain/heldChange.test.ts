import { describe, expect, it } from 'vitest';
import { holdStep, replayHeld, type HeldStep } from '@/domain/heldChange';

const step = (before: unknown, after: unknown, counted = true): HeldStep => ({ before, after, counted });

describe('changes held until the server answers (SPEC 15.2)', () => {
  it('adds what was counted to what is saved now', () => {
    expect(replayHeld([step(3, 4)], 6)).toBe(7);
    expect(replayHeld([step({ mon: 2, tue: 1 }, { mon: 3, tue: 1 })], { mon: 5, tue: 4 })).toEqual({ mon: 6, tue: 4 });
    expect(replayHeld([step([{ sessions: 1 }], [{ sessions: 2 }])], [{ sessions: 3 }])).toEqual([{ sessions: 4 }]);
  });
  it('puts a value that was set as it is', () => {
    expect(replayHeld([step(5, 0, false)], 7)).toBe(0);
  });
  it('never takes a count below nothing, nor past the most it may hold', () => {
    expect(replayHeld([step(2, 0)], 1)).toBe(0);
    expect(replayHeld([step(11, 12)], 12, 12)).toBe(12);
    expect(replayHeld([step({ d: 11 }, { d: 12 })], { d: 12 }, 12)).toEqual({ d: 12 });
  });
  it('keeps the steps short: one of the same kind that follows on is joined', () => {
    const one = holdStep([], step(1, 2));
    expect(holdStep(one, step(2, 3))).toEqual([step(1, 3)]);
    expect(holdStep(one, step(2, 0, false))).toEqual([step(1, 2), step(2, 0, false)]);
    expect(holdStep(one, step(7, 8))).toHaveLength(2);
  });
});
