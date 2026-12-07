import { describe, expect, it } from 'vitest';
import { addForecast, settleForecast } from '@/domain/drill/forecast';
import { currentStep, planDay } from '@/domain/drill/plan';
import { drillStreak, isDrillDue } from '@/domain/drill/status';
import { finishStep, skipDay } from '@/domain/drill/session';
import { testLibrary } from '@/domain/drill/testLibrary';
import { interleave, learnTool } from '@/domain/drill/tools';
import { asDrillState, EMPTY_DRILL, type DrillState } from '@/domain/drill/types';

const LIB = interleave(testLibrary(['problem', 'traps'], 3));
const MON = '2026-12-07';
const at = (day: string) => new Date(`${day}T10:00:00`);

describe('the day plan', () => {
  it('is learn, apply and forecast on a first day', () => {
    expect(planDay(EMPTY_DRILL, LIB, MON)).toEqual(['learn', 'apply', 'forecast']);
    expect(currentStep(EMPTY_DRILL, LIB, MON)).toBe('learn');
  });

  it('adds the review when a learned tool is due, and keeps it once done', () => {
    let s = learnTool(EMPTY_DRILL, LIB[0].id, MON);
    expect(planDay(s, LIB, '2026-12-08')).toEqual(['learn', 'apply', 'review', 'forecast']);
    s = finishStep(s, LIB, '2026-12-08', 'review');
    s = { ...s, tools: { ...s.tools, [LIB[0].id]: { ...s.tools[LIB[0].id], due: '2026-12-11' } } };
    expect(planDay(s, LIB, '2026-12-08')).toContain('review');
  });

  it('brings a forecast back on its day, and the weekly look on a Friday once one is settled', () => {
    let s = addForecast(EMPTY_DRILL, { text: 'x', p: 70, due: '2026-12-10' }, MON);
    expect(planDay(s, LIB, '2026-12-09')).not.toContain('settle');
    expect(planDay(s, LIB, '2026-12-10')[0]).toBe('settle');
    s = settleForecast(s, MON, true, '2026-12-10');
    // marked, but the step stays (and stays current) so he sees the answer and moves on himself
    expect(currentStep(s, LIB, '2026-12-10')).toBe('settle');
    s = finishStep(s, LIB, '2026-12-10', 'settle');
    expect(currentStep(s, LIB, '2026-12-10')).toBe('learn');
    expect(planDay(s, LIB, '2026-12-11')).not.toContain('settle');
    expect(planDay(s, LIB, '2026-12-11')).toContain('weekly');
    expect(planDay(s, LIB, '2026-12-12')).not.toContain('weekly');
  });
});

describe('finishing a day', () => {
  it('closes the day once every step is done, and counts a step twice only once', () => {
    let s: DrillState = EMPTY_DRILL;
    s = finishStep(s, LIB, MON, 'learn');
    s = finishStep(s, LIB, MON, 'learn');
    expect(s.days[MON]).toEqual({ status: 'open', done: ['learn'] });
    s = finishStep(finishStep(s, LIB, MON, 'apply'), LIB, MON, 'forecast');
    expect(s.days[MON].status).toBe('done');
    expect(isDrillDue(s, at(MON))).toBe(false);
    expect(currentStep(s, LIB, MON)).toBeNull();
  });

  it('a skip opens Haus and breaks the streak; a done day stays done', () => {
    const done = { status: 'done' as const, done: [] };
    const s = asDrillState({ days: { '2026-12-05': done, '2026-12-06': done } });
    expect(drillStreak(s, at(MON))).toBe(2);
    const skipped = skipDay(s, MON);
    expect(isDrillDue(skipped, at(MON))).toBe(false);
    expect(drillStreak(skipped, at('2026-12-08'))).toBe(0);
    expect(skipDay(s, '2026-12-06')).toBe(s);
  });

  it('reads an old or empty stored value as a whole state', () => {
    expect(asDrillState(null)).toEqual(EMPTY_DRILL);
    expect(asDrillState({ days: { [MON]: { status: 'open' } as never } }).days[MON]).toEqual({ status: 'open', done: [] });
  });
});
