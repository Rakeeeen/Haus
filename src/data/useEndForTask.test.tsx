// @vitest-environment jsdom
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useEndForTask } from '@/data/useEndForTask';
import type { TimerState } from '@/domain/focus/session';

const saveSessionOnce = vi.fn(async (..._args: unknown[]) => true);
vi.mock('@/data/useFocusRecord', () => ({ saveSessionOnce: (...args: unknown[]) => saveSessionOnce(...args) }));
vi.mock('@/data/useFirebaseSync', () => ({ isServerCurrent: () => true }));

const running: TimerState = { mode: 'focus', running: true, isOvertime: false, overtime: 0, timeLeft: 15 * 60 };

function setup(state: TimerState, taskId: string | undefined = 't1') {
  const calls = { setPlan: vi.fn(), setTask: vi.fn(), finished: vi.fn(() => ({}) as never), onBreak: vi.fn() };
  const { result } = renderHook(() => useEndForTask({
    plan: { current: { packageId: 'free', ...(taskId ? { taskId } : {}) } }, liveTimer: { current: state },
    finishIntoBreak: vi.fn(), snapshot: (next) => ({ ...next, packageId: 'free', taskId: 't1', writtenBy: 'me', at: 0 }), ...calls,
  }));
  return { end: result.current, ...calls };
}

describe('useEndForTask', () => {
  beforeEach(() => saveSessionOnce.mockClear());

  it('saves a session under way once, with its minutes, and goes into a break off the task', async () => {
    const { end, finished, setPlan, onBreak } = setup(running);
    end();
    end(); // asked again while saving
    await waitFor(() => expect(onBreak).toHaveBeenCalled());
    expect(saveSessionOnce).toHaveBeenCalledTimes(1);
    expect(finished).toHaveBeenCalledWith(10, 0);
    expect(saveSessionOnce.mock.calls[0][1]).toMatchObject({ mode: 'break', running: true });
    expect(saveSessionOnce.mock.calls[0][1]).not.toHaveProperty('taskId');
    expect(setPlan).toHaveBeenCalledWith({ packageId: 'free' });
  });

  it('only takes the task off a timer that has not started', () => {
    const { end, setTask } = setup({ ...running, running: false, timeLeft: 25 * 60 });
    end();
    expect(setTask).toHaveBeenCalledWith(undefined);
    expect(saveSessionOnce).not.toHaveBeenCalled();
  });

  it('does nothing with no task on the timer', () => {
    const { end, setTask } = setup(running, '');
    end();
    expect(setTask).not.toHaveBeenCalled();
    expect(saveSessionOnce).not.toHaveBeenCalled();
  });
});
