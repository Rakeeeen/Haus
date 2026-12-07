import { describe, expect, it } from 'vitest';
import { addForecast, brier, calibration, dueForecasts, goldIdea, settleForecast, settleGold, settleList, worstOfWeek } from '@/domain/drill/forecast';
import { testLibrary } from '@/domain/drill/testLibrary';
import { applyTarget, myOpenTasks } from '@/domain/drill/target';
import { EMPTY_DRILL, type Forecast } from '@/domain/drill/types';
import type { Project, Task } from '@/domain/work/types';

const task = (id: string, extra: Partial<Task> = {}): Task => ({
  id, no: 1, title: `task ${id}`, status: 'todo', priority: null, date: null, endDate: null, projectId: null, projectIds: [],
  assignee: null, assigneeUid: null, assigneeUids: ['owner'], createdByUid: null, viewerUids: [], tags: [], description: '',
  createdAt: '', updatedAt: '', doneAt: null, ...extra,
});
const f = (p: number, outcome: boolean): Forecast => ({ id: `${p}${outcome}`, text: '', p, made: '', due: '', outcome });

describe('the forecast book', () => {
  it('keeps one forecast a day and brings it back on its day', () => {
    let s = addForecast(EMPTY_DRILL, { text: ' a ', p: 70, due: '2026-12-10' }, '2026-12-07');
    s = addForecast(s, { text: 'b', p: 80, due: '2026-12-10' }, '2026-12-07');
    expect(s.forecasts).toHaveLength(1);
    expect(s.forecasts[0].text).toBe('b');
    expect(dueForecasts(s, '2026-12-09')).toHaveLength(0);
    expect(dueForecasts(s, '2026-12-12')).toHaveLength(1);
    const marked = settleForecast(s, '2026-12-07', false, '2026-12-12');
    expect(dueForecasts(marked, '2026-12-12')).toHaveLength(0);
    expect(settleList(marked, '2026-12-12')).toHaveLength(1); // marked this morning: still on this morning's list
    expect(settleList(marked, '2026-12-13')).toHaveLength(0);
  });

  it('reads a forecast under 50% as its opposite in the calibration', () => {
    const bins = calibration([f(20, false), f(80, true), f(75, false), f(95, true)]);
    expect(bins.find((b) => b.from === 80)).toEqual({ from: 80, count: 2, hits: 2 });
    expect(bins.find((b) => b.from === 70)).toEqual({ from: 70, count: 1, hits: 0 });
    expect(bins.find((b) => b.from === 90)).toEqual({ from: 90, count: 1, hits: 1 });
  });

  it('scores 0.25 for always saying 50%, and nothing before anything is settled', () => {
    expect(brier([f(50, true), f(50, false)])).toBeCloseTo(0.25);
    expect(brier([])).toBeNull();
  });

  it("finds the week's worst miss only when one landed on the wrong side", () => {
    const s = { ...EMPTY_DRILL, forecasts: [
      { ...f(90, false), id: 'a', settled: '2026-12-10' },
      { ...f(60, false), id: 'b', settled: '2026-12-10' },
      { ...f(95, false), id: 'old', settled: '2026-11-01' },
      { ...f(80, true), id: 'c', settled: '2026-12-10' },
    ] };
    expect(worstOfWeek(s, '2026-12-11')?.id).toBe('a');
    expect(worstOfWeek({ ...EMPTY_DRILL, forecasts: [{ ...f(80, true), settled: '2026-12-10' }] }, '2026-12-11')).toBeNull();
  });

  it('offers a gold line near today\'s price a week out, and settles it itself from a price of that day or later', () => {
    const idea = goldIdea({ price21: 5123, day: '2026-12-07' }, '2026-12-07');
    expect(idea.due).toBe('2026-12-14');
    expect(idea.line % 10).toBe(0);
    expect(Math.abs(idea.line - 5123)).toBeLessThanOrEqual(5123 * 0.02 + 5);
    expect(goldIdea({ price21: 5123, day: '2026-12-07' }, '2026-12-07')).toEqual(idea); // the same all day
    expect(idea.text).toContain('يوم 14/12');

    const s = addForecast(EMPTY_DRILL, { text: idea.text, p: 70, due: idea.due, gold: { line: 5100, start: 5123 } }, '2026-12-07');
    expect(dueForecasts(s, '2026-12-14')).toHaveLength(0); // never his to mark
    expect(settleGold(s, { price21: 5200, day: '2026-12-13' }, '2026-12-14')).toBe(s); // that price is from before its day
    expect(settleGold(s, { price21: 5200, day: '2026-12-14' }, '2026-12-13')).toBe(s); // its day hasn't come
    const done = settleGold(s, { price21: 5200, day: '2026-12-15' }, '2026-12-15');
    expect(done.forecasts[0]).toMatchObject({ outcome: true, settled: '2026-12-15', gold: { line: 5100, start: 5123, end: 5200 } });
    expect(settleList(done, '2026-12-15')).toHaveLength(1);
    expect(settleGold(done, { price21: 5000, day: '2026-12-16' }, '2026-12-16')).toBe(done); // settled once
    expect(settleGold(s, { price21: 5100, day: '2026-12-14' }, '2026-12-14').forecasts[0].outcome).toBe(false); // on the line isn't above it
  });
});

describe('what the tool is applied to', () => {
  const tool = testLibrary(['problem'], 1)[0][0];
  const project = { id: 'p', name: 'Haus', status: 'active' } as Project;

  it('puts tasks under way first, and leaves out other people’s', () => {
    const list = myOpenTasks([task('a', { priority: 'low' }), task('b', { status: 'doing' }), task('c', { priority: 'high' }), task('d', { assigneeUids: ['g'] }), task('e', { status: 'done' })], [], '2026-12-07');
    expect(list.map((t) => t.id)).toEqual(['b', 'c', 'a']);
  });

  it('leaves out tasks of finished or paused projects, and ones dated more than a month back', () => {
    const projects = [project, { ...project, id: 'gone', status: 'done' }, { ...project, id: 'rest', status: 'paused' }] as Project[];
    const list = myOpenTasks([
      task('live', { projectIds: ['p'] }),
      task('finished', { projectIds: ['gone'] }),
      task('paused', { projectIds: ['p', 'rest'] }),
      task('old', { date: '2026-10-01' }),
      task('old but ends soon', { date: '2026-10-01', endDate: '2026-12-20' }),
      task('month ago', { date: '2026-11-07' }),
    ], projects, '2026-12-07');
    expect(list.map((t) => t.id)).toEqual(['old but ends soon', 'month ago', 'live']); // undated last
  });

  it('is a task two days in three, else a question from life; a project when there are no tasks', () => {
    const kinds = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'].map((d) => applyTarget(tool, [task('a')], [project], d).kind);
    expect(kinds.filter((k) => k === 'life')).toHaveLength(1);
    expect(kinds.filter((k) => k === 'task')).toHaveLength(3);
    const noTasks = ['2026-12-07', '2026-12-08', '2026-12-09'].map((d) => applyTarget(tool, [], [project], d).kind);
    expect(noTasks).toContain('project');
    expect(applyTarget(tool, [], [], '2026-12-08').kind).toBe('life');
  });
});
