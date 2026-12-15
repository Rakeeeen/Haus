import { describe, expect, it } from 'vitest';
import { normalizeProject, normalizeTask } from '@/domain/work/sharing';
import {
  activeSprint, backlogOf, canStart, daysLeft, followingDates, followingSprint, matchesSprint, newSprint, nextSprintNo,
  normalizeSprint, recentAverage, sortSprints, sprintEndFor, sprintMinutes, sprintOfTask, sprintProgress, staleSprintViewers,
} from '@/domain/work/sprints';
import type { Sprint, Task } from '@/domain/work/types';

const now = new Date(2026, 11, 15, 10);
const sprint = (id: string, extra: Partial<Sprint> = {}) =>
  normalizeSprint({ id, projectId: 'p', no: 1, start: '2026-12-14', end: '2026-12-20', ...extra });
const task = (id: string, extra: Partial<Task> = {}) => normalizeTask({ id, projectId: 'p', ...extra });

describe('sprints of a project', () => {
  it('lasts a week, both days included, and counts from 1', () => {
    expect(sprintEndFor('2026-12-14')).toBe('2026-12-20');
    expect(nextSprintNo([], 'p')).toBe(1);
    expect(nextSprintNo([sprint('a', { no: 3 }), sprint('b', { no: 9, projectId: 'other' })], 'p')).toBe(4);
  });

  it('runs one at a time', () => {
    const running = sprint('a', { status: 'active' });
    const next = sprint('b', { no: 2 });
    expect(activeSprint([running, next], 'p')).toBe(running);
    expect(canStart(next, [running, next])).toBe(false);
    expect(canStart(next, [next])).toBe(true);
  });

  it('puts the running one first, then the planned, then the finished (latest first)', () => {
    const all = [sprint('d1', { status: 'done' }), sprint('p3', { no: 3 }), sprint('d2', { status: 'done', no: 2 }), sprint('run', { status: 'active', no: 4 })];
    expect(sortSprints(all).map((s) => s.id)).toEqual(['run', 'p3', 'd2', 'd1']);
  });
});

describe('a sprint\'s tasks', () => {
  const sprints = [sprint('a', { status: 'active' }), sprint('old', { status: 'done' })];

  it('forgets a sprint the task has left the project of', () => {
    expect(sprintOfTask(task('t', { sprintId: 'a' }), sprints)?.id).toBe('a');
    expect(sprintOfTask(task('t', { sprintId: 'a', projectId: 'other' }), sprints)).toBeNull();
  });

  it('counts finished over all, leaving out the dropped', () => {
    const tasks = [task('1', { sprintId: 'a', status: 'done' }), task('2', { sprintId: 'a' }), task('3', { sprintId: 'a', status: 'dropped' })];
    expect(sprintProgress(sprints[0], tasks)).toEqual({ done: 1, total: 2 });
  });

  it('offers the open tasks that are in no unfinished sprint', () => {
    const tasks = [task('free'), task('taken', { sprintId: 'a' }), task('left', { sprintId: 'old' }), task('done', { status: 'done' })];
    expect(backlogOf(tasks, 'p', sprints).map((t) => t.id)).toEqual(['free', 'left']);
  });

  it('counts only the focus spent on the sprint\'s days', () => {
    const time = { '1': { minutes: 90, sessions: 3, days: { '2026-12-10': 40, '2026-12-14': 25, '2026-12-20': 25 } } };
    expect(sprintMinutes(sprints[0], [task('1', { sprintId: 'a' })], time)).toBe(50);
  });

  it('narrows a list by sprint', () => {
    const mine = task('t', { sprintId: 'a' });
    expect(matchesSprint(mine, 'all', sprints)).toBe(true);
    expect(matchesSprint(mine, 'active', sprints)).toBe(true);
    expect(matchesSprint(mine, 'a', sprints)).toBe(true);
    expect(matchesSprint(mine, 'none', sprints)).toBe(false);
    expect(matchesSprint(task('u'), 'none', sprints)).toBe(true);
  });
});

describe('time and planning', () => {
  it('counts today among the days left', () => {
    expect(daysLeft(sprint('a'), now)).toBe(6);
    expect(daysLeft(sprint('a', { end: '2026-12-15' }), now)).toBe(1);
    expect(daysLeft(sprint('a', { end: '2026-12-13' }), now)).toBe(-1);
  });

  it('averages the last three finished sprints', () => {
    const done = (no: number, d: number) => sprint(`s${no}`, { no, status: 'done', result: { done: d, total: d, minutes: d * 60 } });
    expect(recentAverage([done(1, 100), done(2, 3), done(3, 4), done(4, 5)], 'p')).toEqual({ count: 3, done: 4, minutes: 240 });
    expect(recentAverage([sprint('a')], 'p')).toBeNull();
  });

  it('starts the sprint that takes the leftovers after this one, never in the past', () => {
    expect(followingDates(sprint('a'), now)).toEqual({ start: '2026-12-21', end: '2026-12-27' });
    expect(followingDates(sprint('a', { start: '2026-11-01', end: '2026-11-14' }), now)).toEqual({ start: '2026-12-15', end: '2026-12-28' });
    expect(followingSprint(sprint('a'), [sprint('a'), sprint('c', { no: 3 }), sprint('b', { no: 2 })])?.id).toBe('b');
  });

  it('is seen by the project\'s members, and follows them', () => {
    const project = normalizeProject({ id: 'p', memberUids: ['g1'] });
    const made = newSprint(project, [], { name: '', goal: 'x', start: '2026-12-14', end: '2026-12-20' }, now);
    expect(made).toMatchObject({ no: 1, status: 'planned', viewerUids: ['g1'] });
    expect(staleSprintViewers([sprint('a', { viewerUids: [] })], project)).toEqual([{ id: 'a', viewerUids: ['g1'] }]);
    expect(staleSprintViewers([sprint('a', { viewerUids: ['g1'] })], project)).toEqual([]);
  });
});
