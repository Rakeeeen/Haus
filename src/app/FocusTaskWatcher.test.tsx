// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FocusTaskWatcher } from '@/app/FocusTaskWatcher';

const timer = { taskId: 't1' as string | undefined, running: false, mode: 'focus', isOvertime: false, timeLeft: 1500, focusDuration: 25, hydrated: true, endForTask: vi.fn() };
const work = { tasks: [{ id: 't1', status: 'todo' }], ready: true, startTask: vi.fn(async () => null), stopTask: vi.fn(async () => {}) };
const saved: { moved: { id: string; from: string } | null } = { moved: null };
const setMoved = vi.fn((next) => { saved.moved = next; });

vi.mock('@/data/usePomodoro', () => ({ usePomodoro: () => timer }));
vi.mock('@/data/useWork', () => ({ useWork: () => work }));
vi.mock('@/data/useFirebaseSync', () => ({ useFirebaseSync: () => [saved.moved, setMoved, true] }));

describe('FocusTaskWatcher', () => {
  beforeEach(() => {
    Object.assign(timer, { taskId: 't1', running: false, mode: 'focus', isOvertime: false, timeLeft: 1500, hydrated: true });
    saved.moved = null;
    work.startTask.mockClear();
    work.stopTask.mockClear();
  });

  it('says the task is being worked on once its session runs, and only once', () => {
    const view = render(<FocusTaskWatcher />);
    expect(work.startTask).not.toHaveBeenCalled();
    timer.running = true;
    view.rerender(<FocusTaskWatcher />);
    view.rerender(<FocusTaskWatcher />);
    expect(work.startTask).toHaveBeenCalledTimes(1);
    expect(work.startTask).toHaveBeenCalledWith('t1');
  });

  it('follows the task picked while the session runs', () => {
    timer.running = true;
    const view = render(<FocusTaskWatcher />);
    timer.taskId = 't2';
    view.rerender(<FocusTaskWatcher />);
    expect(work.startTask).toHaveBeenLastCalledWith('t2');
  });

  it('keeps it in Doing through a pause, and puts it back when the session goes into its break', () => {
    saved.moved = { id: 't1', from: 'todo' };
    Object.assign(timer, { timeLeft: 600 });
    const view = render(<FocusTaskWatcher />);
    expect(work.stopTask).not.toHaveBeenCalled();
    Object.assign(timer, { mode: 'break', running: true });
    view.rerender(<FocusTaskWatcher />);
    expect(work.stopTask).toHaveBeenCalledWith('t1', 'todo');
    expect(saved.moved).toBeNull();
  });

  it('takes nothing from a timer that has not been read yet', () => {
    saved.moved = { id: 't1', from: 'hold' };
    timer.hydrated = false;
    render(<FocusTaskWatcher />);
    expect(work.stopTask).not.toHaveBeenCalled();
  });
});
