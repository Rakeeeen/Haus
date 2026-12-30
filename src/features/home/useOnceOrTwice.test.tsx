// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useOnceOrTwice } from '@/features/home/useOnceOrTwice';

describe('one press or two (SPEC 4.16)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('does the single press only once no second has followed, and the double one instead of it', () => {
    const once = vi.fn();
    const twice = vi.fn();
    const press = renderHook(() => useOnceOrTwice()).result.current;

    press('water', once, twice);
    expect(once).not.toHaveBeenCalled();
    vi.advanceTimersByTime(400);
    expect(once).toHaveBeenCalledTimes(1);

    press('water', once, twice);
    vi.advanceTimersByTime(100);
    press('water', once, twice);
    vi.advanceTimersByTime(1000);
    expect(twice).toHaveBeenCalledTimes(1);
    expect(once).toHaveBeenCalledTimes(1);
  });
});
