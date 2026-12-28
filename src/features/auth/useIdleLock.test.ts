// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useIdleLock } from '@/features/auth/useIdleLock';

const HOUR = 3_600_000;
const press = () => act(() => { window.dispatchEvent(new Event('pointerdown')); });

describe('the idle lock', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-15T12:00:00Z')); localStorage.clear(); });
  afterEach(() => { vi.useRealTimers(); });

  it('stays open for as long as Haus is used, however long that is', () => {
    const { result } = renderHook(() => useIdleLock());
    act(() => result.current[1](true));
    for (let i = 0; i < 8; i++) { vi.advanceTimersByTime(HOUR / 2); press(); }
    expect(result.current[0]).toBe(true);
  });

  it('asks again at the first touch after an hour away, and that touch renews nothing', () => {
    const { result } = renderHook(() => useIdleLock());
    act(() => result.current[1](true));
    vi.advanceTimersByTime(HOUR);
    expect(result.current[0]).toBe(true); // nothing has touched it: the reminders go on
    const kept = localStorage.getItem('biometric_cleared_at');
    press();
    expect(result.current[0]).toBe(false);
    expect(localStorage.getItem('biometric_cleared_at')).toBe(kept);
  });
});
