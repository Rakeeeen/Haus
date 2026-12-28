import { describe, expect, it } from 'vitest';
import { stateFor, type Facts } from '@/domain/health/advice';

const night = { from: 0.125, to: 0.42, start: 21, end: 4 };
const fine: Facts = { eaten: 1200, budget: 1800, asleep: 420, sleepGoal: 420, steps: 7000, stepGoal: 8000, glasses: 8, glassGoal: 12, night };
const at = (hour: number, minute = 0) => new Date(2026, 2, 2, hour, minute);

describe('how he stands', () => {
  it('sums him up in one line', () => {
    expect(stateFor(fine, at(15))).toContain('You are doing well today.');
    expect(stateFor({ ...fine, asleep: 250 }, at(15))).toContain('You are tired');
    expect(stateFor({ ...fine, glasses: 0, steps: 100 }, at(19))).toContain('behind on water and walking');
    expect(stateFor({ ...fine, glasses: 0, steps: 500, fast: 'day' }, at(16))).not.toContain('behind');
  });
  it('never says he is doing well while he is up in his sleep time, and knows exams', () => {
    const late = stateFor({ ...fine, examDays: true }, at(23));
    expect(late).toContain('You are up in your sleep time.');
    expect(late).toContain('Exams have your sleep out of place');
  });
});
