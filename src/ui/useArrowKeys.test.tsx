// @vitest-environment jsdom
import { fireEvent, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useArrowKeys } from '@/ui/useArrowKeys';

const press = (key: string) => fireEvent.keyDown(window, { key });

describe('the arrows’ one holder (SPEC 4.8)', () => {
  it('leaves them to the screen that uses them, and takes them when it is gone', () => {
    const tabs = vi.fn();
    const days = vi.fn();
    const screen = renderHook(() => useArrowKeys(days, days));
    const app = renderHook(() => useArrowKeys(tabs, tabs, 'across', { fallback: true }));
    press('ArrowRight');
    expect([days.mock.calls.length, tabs.mock.calls.length]).toEqual([1, 0]);
    screen.unmount();
    press('ArrowRight');
    expect(tabs).toHaveBeenCalledTimes(1);
    app.unmount();
  });
  it('does nothing while switched off, and leaves the key alone', () => {
    const tabs = vi.fn();
    const app = renderHook(() => useArrowKeys(tabs, tabs, 'across', { fallback: true, off: true }));
    expect(press('ArrowLeft')).toBe(true);
    expect(tabs).not.toHaveBeenCalled();
    app.unmount();
  });
});
