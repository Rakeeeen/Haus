// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useTimerState } from '@/data/useTimerState';

describe('the timer’s numbers', () => {
  it('draw nothing again when set to what they already are (the countdown asks five times a second)', () => {
    let renders = 0;
    const { result } = renderHook(() => { renders += 1; return useTimerState(25); });
    act(() => result.current.set({ timeLeft: 1499 }));
    const after = renders;
    for (let i = 0; i < 5; i += 1) act(() => result.current.set({ timeLeft: 1499 }));
    act(() => result.current.applyTimer({ timeLeft: 1499, running: false, mode: 'focus', overtime: 0, isOvertime: false }));
    // React may look once more before it settles on the same state; it must not draw for each.
    expect(renders - after).toBeLessThanOrEqual(1);
    expect(result.current.timeLeft).toBe(1499);
  });
});
