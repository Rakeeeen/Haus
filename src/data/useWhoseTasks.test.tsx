// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useWhoseTasks } from '@/data/useWhoseTasks';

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
