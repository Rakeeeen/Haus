import { describe, expect, it } from 'vitest';
import { addTaskTime, focusTaskOptions, taskTimeLabel } from '@/domain/focus/taskTime';
import type { Task } from '@/domain/work/types';

const task = (id: string, extra: Partial<Task> = {}) =>
  ({ id, no: 1, title: id, status: 'todo', priority: null, date: null, assigneeUids: ['me'], createdAt: '', ...extra }) as Task;

describe('time on tasks', () => {
  it('adds a session to the task, and nothing for a session with no task', () => {
    const once = addTaskTime({}, 'a', 25);
    expect(addTaskTime(once, 'a', 10)).toEqual({ a: { minutes: 35, sessions: 2 } });
    expect(addTaskTime(once, undefined, 10)).toBe(once);
  });

  it('reads as hours, minutes and sessions', () => {
    expect(taskTimeLabel(undefined)).toBe('No focus yet');
    expect(taskTimeLabel({ minutes: 135, sessions: 4 })).toBe('2h 15m · 4 sessions');
    expect(taskTimeLabel({ minutes: 60, sessions: 1 })).toBe('1h · 1 session');
  });

  it('offers the open tasks that are mine, and keeps the chosen one', () => {
    const tasks = [task('open'), task('done', { status: 'done' }), task('theirs', { assigneeUids: ['x'] })];
    expect(focusTaskOptions(tasks, 'me', undefined).map((o) => o.value)).toEqual(['open']);
    expect(focusTaskOptions(tasks, 'me', 'done').map((o) => o.value)).toContain('done');
  });
});
