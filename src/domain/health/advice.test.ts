import { describe, expect, it } from 'vitest';
import { adviceFor, type Facts } from '@/domain/health/advice';

const night = { from: 0.125, to: 0.42, start: 21, end: 4 };
const fine: Facts = { eaten: 1200, budget: 1800, asleep: 420, sleepGoal: 420, steps: 7000, stepGoal: 8000, glasses: 8, glassGoal: 12, night };
const at = (hour: number, minute = 0) => new Date(2026, 2, 2, hour, minute);

describe('what to do now', () => {
  it('sends him to sleep in his night, and warns him the hour before', () => {
    expect(adviceFor(fine, at(23)).action).toBe('It is your sleep time: put the screen down and sleep.');
    expect(adviceFor({ ...fine, exam: '2026-03-03T11:00:00' }, at(2)).action).toContain('your exam is at');
    expect(adviceFor(fine, at(20, 30)).action).toContain('to your bedtime');
  });

  it('says the most pressing thing of the day', () => {
    expect(adviceFor({ ...fine, asleep: 250 }, at(9)).action).toContain('You only slept');
    expect(adviceFor({ ...fine, glasses: 1 }, at(14)).action).toContain('Drink a glass of water');
    expect(adviceFor({ ...fine, eaten: 2000 }, at(15)).action).toContain('200 calories over');
    expect(adviceFor({ ...fine, steps: 2000 }, at(17)).action).toContain('Walk for 60 minutes');
    expect(adviceFor(fine, at(15)).action).toBe('All is on track: carry on.');
    expect(adviceFor({ ...fine, steps: 500 }, at(13)).action).toContain('your steps are behind');
  });

  it('sums him up in one line', () => {
    expect(adviceFor(fine, at(15)).state).toContain('You are doing well today.');
    expect(adviceFor({ ...fine, asleep: 250 }, at(15)).state).toContain('You are tired');
    expect(adviceFor({ ...fine, glasses: 0, steps: 100 }, at(19)).state).toContain('behind on water and walking');
  });
  it('asks for no water, food or walk in the daytime of a fast, and spreads the water over its night', () => {
    const fasting = adviceFor({ ...fine, glasses: 0, steps: 500, fast: 'day' }, at(16));
    expect(fasting.action).toContain('You are fasting');
    expect(fasting.state).not.toContain('behind');
    expect(adviceFor({ ...fine, glasses: 3, fast: 'night' }, at(19)).action).toContain('over the night');
  });
  it('never says he is doing well while he is up in his sleep time, and knows exams and what he is on', () => {
    const late = adviceFor({ ...fine, examDays: true, doing: 'مذاكرة' }, at(23));
    expect(late.action).toContain('“مذاكرة”');
    expect(late.state).toContain('You are up in your sleep time.');
    expect(late.state).toContain('Exams have your sleep out of place');
    expect(adviceFor({ ...fine, asleep: 250, examDays: true }, at(9)).action).toContain('sleep as soon as your studying is done');
  });
});
