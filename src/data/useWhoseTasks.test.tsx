// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useWhoseTasks } from '@/data/useWhoseTasks';

// Choices are kept with the account (data/usePreference); here, in this browser's storage, as they were before.
vi.mock('@/data/usePreference', async () => ({ usePreference: (await import('@/lib/useStoredState')).useStoredState }));

describe('useWhoseTasks', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the All tasks page\'s choice apart from the Tasks hub\'s', () => {
    const hub = renderHook(() => useWhoseTasks('hub'));
    const all = renderHook(() => useWhoseTasks('all'));
    act(() => hub.result.current[1]('all'));
    expect(hub.result.current[0]).toBe('all');
    expect(all.result.current[0]).toBe('mine');
    expect(localStorage.getItem('work_whose')).toBe('"all"');
    expect(localStorage.getItem('work_tasks_whose')).toBeNull();
  });

  it('follows the hub by default, which is what Home reads', () => {
    localStorage.setItem('work_whose', '"all"');
    const home = renderHook(() => useWhoseTasks());
    expect(home.result.current[0]).toBe('all');
  });
});
