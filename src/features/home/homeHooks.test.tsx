// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCardSelection } from '@/features/home/useCardSelection';
import { useNow } from '@/ui/useNow';
import { forgetLeftCard, useZenMode } from '@/features/home/useZenMode';

const at = (minutes: number) => new Date(new Date('2026-11-09T10:00:00').getTime() + minutes * 60_000);

beforeEach(() => { forgetLeftCard(); vi.useFakeTimers(); vi.setSystemTime(at(0)); });
afterEach(() => vi.useRealTimers());

describe('useCardSelection', () => {
  it('starts on Time, the system\'s default', () => {
    const { result } = renderHook(() => useCardSelection({ focusRunning: false, now: at(0) }));
    expect(result.current.activeCardId).toBe('time');
  });

  it('comes back on the system\'s card from the first frame, not the one left', () => {
    const first = renderHook(() => useCardSelection({ focusRunning: false, now: at(0) }));
    act(() => first.result.current.pickCard('pages'));
    first.unmount();
    const opened: string[] = [];
    renderHook(() => { const { activeCardId } = useCardSelection({ focusRunning: false, now: at(0) }); opened.push(activeCardId); });
    expect(new Set(opened)).toEqual(new Set(['time']));
  });

  it('a running focus session takes over, and gives it back when it ends', () => {
    const { result, rerender } = renderHook((p: { running: boolean }) => useCardSelection({ focusRunning: p.running, now: at(0) }), { initialProps: { running: true } });
    expect(result.current.activeCardId).toBe('pomodoro');
    rerender({ running: false });
    expect(result.current.activeCardId).toBe('time');
  });

  it('a running session takes over at any hour, the focus night included', () => {
    const { result } = renderHook(() => useCardSelection({ focusRunning: true, now: new Date('2026-11-09T00:30:00') }));
    expect(result.current.activeCardId).toBe('pomodoro');
  });

  it('a card you pick holds for 30 seconds, then the system\'s pick returns', () => {
    const { result, rerender } = renderHook((p: { now: Date }) => useCardSelection({ focusRunning: false, now: p.now }), { initialProps: { now: at(0) } });
    act(() => result.current.pickCard('water'));
    rerender({ now: new Date(at(0).getTime() + 20_000) });
    expect(result.current.activeCardId).toBe('water');
    rerender({ now: new Date(at(0).getTime() + 40_000) });
    expect(result.current.activeCardId).toBe('time');
  });
});

describe('useZenMode', () => {
  it('is found grown again after Home was left and come back to', () => {
    const open = () => renderHook((p: { now: Date }) => useZenMode({ cardId: 'time', focusActive: false, now: p.now }), { initialProps: { now: at(0) } });
    const first = open();
    act(() => { vi.setSystemTime(at(5)); });
    first.rerender({ now: at(5) });
    first.unmount();
    const back = open();
    expect(back.result.current.zenActive).toBe(true);
    // Waved off, it is left small.
    act(() => back.result.current.exitZen());
    back.unmount();
    expect(open().result.current.zenActive).toBe(false);
  });

  it('takes over after five undisturbed minutes on the Time card', () => {
    const { result, rerender } = renderHook((p: { now: Date }) => useZenMode({ cardId: 'time', focusActive: false, now: p.now }), { initialProps: { now: at(0) } });
    expect(result.current.zenActive).toBe(false);
    rerender({ now: at(4) });
    expect(result.current.zenActive).toBe(false);
    act(() => { vi.setSystemTime(at(5)); });
    rerender({ now: at(5) });
    expect(result.current.zenActive).toBe(true);
  });

  it('is only for Time, or Focus while a session runs — never Water or Finance', () => {
    const { result, rerender } = renderHook((p: { now: Date }) => useZenMode({ cardId: 'water', focusActive: true, now: p.now }), { initialProps: { now: at(0) } });
    act(() => { vi.setSystemTime(at(10)); });
    rerender({ now: at(10) });
    expect(result.current.zenActive).toBe(false);
  });

  it('Focus counts only while a session is running', () => {
    const { result, rerender } = renderHook((p: { now: Date; active: boolean }) => useZenMode({ cardId: 'pomodoro', focusActive: p.active, now: p.now }), { initialProps: { now: at(0), active: false } });
    act(() => { vi.setSystemTime(at(10)); });
    rerender({ now: at(10), active: false });
    expect(result.current.zenActive).toBe(false);
  });
});

describe('useNow', () => {
  it('changes only when the minute turns or five seconds have passed, not every second', () => {
    const { result } = renderHook(() => useNow());
    const first = result.current;
    act(() => { vi.advanceTimersByTime(3000); });
    expect(result.current).toBe(first);
    act(() => { vi.advanceTimersByTime(3000); });
    expect(result.current).not.toBe(first);
  });
});

describe('useZenMode, away from Home (SPEC 4.9)', () => {
  const open = (now: Date) => renderHook((p: { now: Date }) => useZenMode({ cardId: 'time', focusActive: false, now: p.now }), { initialProps: { now } });

  it('counts the wait to grow again while Home is away', () => {
    const first = open(at(0));
    if (!first.result.current.zenActive) { act(() => { vi.setSystemTime(at(5)); }); first.rerender({ now: at(5) }); }
    act(() => first.result.current.exitZen());
    first.unmount();

    act(() => { vi.setSystemTime(Date.now() + 60_000); });
    const soon = open(new Date());
    expect(soon.result.current.zenActive).toBe(false);
    soon.unmount();

    act(() => { vi.setSystemTime(Date.now() + 3 * 60_000); });
    expect(open(new Date()).result.current.zenActive).toBe(true);
  });
});
