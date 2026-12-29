// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useWaterTally } from '@/data/useWaterTally';
import { undoLast, resetUndoForTests } from '@/lib/undoStack';

const store = new Map<string, unknown>();
vi.mock('@/data/useFirebaseSync', async () => {
  const { useReducer } = await import('react');
  return {
    useFirebaseSync: <T,>(key: string, initial: T) => {
      const [, redraw] = useReducer((n: number) => n + 1, 0);
      const set = (next: T | ((was: T) => T)) => { store.set(key, next instanceof Function ? next((store.get(key) as T) ?? initial) : next); redraw(); };
      return [(store.get(key) as T) ?? initial, set, true] as const;
    },
  };
});
vi.mock('@/data/useHijriShift', () => ({ useHijriShift: () => 0 }));

const now = new Date(2026, 10, 9, 10);
const record = () => (store.get('daily_history') as Record<string, { water: number }>)?.['2026-11-09']?.water;
const tally = () => renderHook(() => useWaterTally('owner', undefined, now));

beforeEach(() => { store.clear(); resetUndoForTests(); });

describe('the day’s record of water (SPEC 4.14)', () => {
  it('goes up and down with the glasses, undo and reset included', async () => {
    const view = tally();
    act(() => view.result.current.drink('a glass'));
    act(() => view.result.current.drink('a glass'));
    expect(record()).toBe(2);
    act(() => view.result.current.takeBack('removed'));
    expect(record()).toBe(1);
    await act(async () => { await undoLast(); });
    expect(record()).toBe(2);
    act(() => view.result.current.empty('reset'));
    expect(record()).toBe(0);
  });
});

describe('the day’s twelve (SPEC 5.5)', () => {
  it('takes no glass past the goal, live or late', () => {
    store.set('hydration_glasses', 12);
    const view = tally();
    expect(view.result.current.full).toBe(true);
    act(() => view.result.current.drink('a glass'));
    expect(store.get('hydration_glasses')).toBe(12);
  });
  it('is not full below it', () => {
    store.set('hydration_glasses', 11);
    const view = tally();
    expect(view.result.current.full).toBe(false);
    act(() => view.result.current.drink('a glass'));
    expect(view.result.current.full).toBe(true);
    act(() => view.result.current.drink('one more'));
    expect(store.get('hydration_glasses')).toBe(12);
  });
});

