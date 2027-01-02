import { describe, expect, it } from 'vitest';
import { guestTasks } from '@/domain/guests/tasks';
import { normalizeTask } from '@/domain/work/sharing';
import type { Task } from '@/domain/work/types';

const TODAY = '2026-12-15';
const task = (id: string, extra: Partial<Task> = {}) => normalizeTask({ id, title: id, status: 'todo', date: TODAY, assigneeUids: ['g1'], ...extra });
const ids = (list: Task[]) => list.map((t) => t.id).sort();

describe('guestTasks', () => {
  const tasks = [
    task('today'), task('late', { date: '2026-12-10' }), task('later', { date: '2026-12-20' }),
    task('done', { status: 'done', doneAt: new Date(2026, 11, 15, 10).toISOString() }),
    task('old', { status: 'done', doneAt: new Date(2026, 11, 2).toISOString() }),
    task('other', { assigneeUids: ['g2'] }), task('worked', { assigneeUids: ['g2'] }),
  ];

  it('puts the late ahead of today, and keeps what is finished today apart', () => {
    const found = guestTasks(tasks, 'g1', TODAY);
    expect(found.due.map((t) => t.id)).toEqual(['late', 'today']);
    expect(ids(found.done)).toEqual(['done']);
  });

  it('counts as theirs what they are on and what they put time into', () => {
    expect(ids(guestTasks(tasks, 'g1', TODAY, { worked: {} }).all)).toEqual(['done', 'late', 'later', 'old', 'today', 'worked']);
  });
});
