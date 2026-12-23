// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { preview } from '@/lib/noticeStore';
import { AFTER_HOLD_MS, SHOWN_MS, useArrival } from '@/shared/notices/useArrival';

const notice = (key: string) => ({ key, kind: 'tasks' as const, title: 't', body: 'b', to: 'work' });

beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
afterEach(() => vi.useRealTimers());

describe('a notification that has just arrived', () => {
  it('is shown for a few seconds', () => {
    const { result } = renderHook(() => useArrival());
    act(() => { vi.advanceTimersByTime(1); preview(notice('a')); });
    expect(result.current.shown?.key).toBe('a');
    act(() => { vi.advanceTimersByTime(SHOWN_MS); });
    expect(result.current.shown).toBeNull();
  });

  it('stays while held, and goes a moment after being let go', () => {
    const { result } = renderHook(() => useArrival());
    act(() => { vi.advanceTimersByTime(1); preview(notice('b')); });
    act(() => result.current.hold());
    act(() => { vi.advanceTimersByTime(SHOWN_MS * 3); });
    expect(result.current.shown?.key).toBe('b');
    act(() => result.current.release());
    act(() => { vi.advanceTimersByTime(AFTER_HOLD_MS); });
    expect(result.current.shown).toBeNull();
  });
});
