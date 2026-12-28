import { describe, expect, it } from 'vitest';
import { sleepPatterns } from '@/domain/health/coach/patterns';
import { planFor, yesterdayKept } from '@/domain/health/coach/plan';
import { weekReport } from '@/domain/health/coach/report';
import type { Context, DayRecord } from '@/domain/health/coach/types';

const context: Context = { goals: { budget: 2000, sleep: 420, steps: 8000, glasses: 12 }, bedAt: 21, tired: false, examDays: false, weighedAgo: 3 };
const good: DayRecord = { day: '', eaten: 1800, meals: 3, asleep: 430, bed: 21, steps: 9000, glasses: 12, focus: 120 };
const records = (over: Partial<DayRecord> = {}) => (day: string): DayRecord => ({ ...good, ...over, day });
const TODAY = '2026-12-15';

describe('the week', () => {
  it('scores each against its goal and names the weakest', () => {
    const report = weekReport(records({ steps: 2000, bed: 1 }), context, TODAY);
    expect(report.weakest).toBe('move');
    expect(report.pillars.find((p) => p.id === 'move')).toMatchObject({ score: 25, average: 2000, count: 0, change: 0 });
    expect(report.pillars.find((p) => p.id === 'sleep')).toMatchObject({ score: 100, count: 7 });
  });

  it('says nothing where nothing was counted', () => {
    const empty = weekReport(records({ eaten: 0, meals: 0, asleep: 0, bed: null, steps: 0, glasses: 0 }), context, TODAY);
    expect(empty).toMatchObject({ score: null, weakest: null });
  });
});

describe('what to do today', () => {
  const plan = (day: Partial<DayRecord>, over: Partial<Context> = {}) => {
    const c = { ...context, ...over };
    return planFor(weekReport(records(day), c, TODAY), records(day)(TODAY), c);
  };

  it('asks for nothing when all is well', () => expect(plan({})).toEqual([]));

  it('asks for the next step up, the furthest behind first, three at most', () => {
    const actions = plan({ steps: 2000, glasses: 4, asleep: 300, eaten: 0, meals: 0 });
    expect(actions).toHaveLength(3);
    expect(plan({ steps: 2000 })).toEqual([{ kind: 'steps', reason: 'low-week', figure: 2000, target: 3500, done: 2000 }]);
  });

  it('puts a tired body to bed and asks it for no extra walk', () => {
    const actions = plan({ steps: 4000 }, { tired: true });
    expect(actions[0]).toMatchObject({ kind: 'bed', reason: 'tired' });
    expect(actions[1]).toMatchObject({ kind: 'steps', target: 4000 });
  });

  it('asks a study night only to sleep when the studying ends', () => {
    expect(plan({}, { examDays: true, studyUntil: 3 })).toEqual([{ kind: 'bed', reason: 'study', figure: 430, target: 3, done: null }]);
  });

  it('checks yesterday’s against what was done', () => {
    expect(yesterdayKept(records({ glasses: 4 }), context, TODAY)).toEqual([{ action: expect.objectContaining({ kind: 'water', target: 7 }), kept: false }]);
  });
});

describe('what a short night costs', () => {
  const some = (day: string) => (Number(day.slice(-2)) % 2 ? { ...good, day, asleep: 300, eaten: 2600 } : { ...good, day });

  it('is told where the gap is real', () => {
    expect(sleepPatterns(some, 420, TODAY)).toEqual([{ measure: 'eaten', afterShort: 2600, afterFull: 1800 }]);
    expect(sleepPatterns(records(), 420, TODAY)).toEqual([]);
  });
});
