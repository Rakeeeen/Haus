import { describe, it, expect } from 'vitest';
import { buildGrowth, nextAim } from '@/domain/growth';

const now = new Date(2026, 11, 15, 14); // a Tuesday
const day = (offset: number) => new Date(2026, 11, 15 + offset).toDateString();

describe('nextAim', () => {
  it('is a step past the better of the latest and the recent average', () => {
    expect(nextAim([4, 6, 5], 12, 1)).toBe(6);
    expect(nextAim([2, 2, 8], 12, 1)).toBe(9);
  });
  it('never passes the goal, and rounds up to whole steps', () => {
    expect(nextAim([12, 12, 12], 12, 1)).toBe(12);
    expect(nextAim([100, 130], 600, 30)).toBe(150);
  });
});

describe('buildGrowth', () => {
  const history = { [day(-2)]: 4, [day(-1)]: 6, [day(0)]: 1 };

  it('runs the week Saturday to Friday, with today and tomorrow in their places', () => {
    const g = buildGrowth(history, 3, 'week', { goal: 12, step: 1 }, now);
    expect(g.points.map((p) => p.label)).toEqual(['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
    expect(g.points.map((p) => p.when)).toEqual(['past', 'past', 'past', 'today', 'tomorrow', 'later', 'later']);
    expect(g.points[3].value).toBe(4); // today's archived 1 and live 3
    expect(g).toMatchObject({ yesterday: 6, today: 4 });
    expect(g.points[4].trend).toBe(g.tomorrow);
  });

  it('gives a Friday one more point, so tomorrow has its place', () => {
    const friday = new Date(2026, 11, 18, 14);
    const points = buildGrowth({}, 2, 'week', { goal: 12, step: 1 }, friday).points;
    expect(points.map((p) => p.when).slice(-2)).toEqual(['today', 'tomorrow']);
    expect(points[7].label).toBe('Sat');
  });

  it('smooths the trend over the days before', () => {
    const g = buildGrowth(history, 3, 'week', { goal: 12, step: 1 }, now);
    expect(g.points[3].trend).toBeCloseTo((4 + 6 + 4) / 3);
  });

  it('charts a month day by day and a year month by month', () => {
    const month = buildGrowth(history, 3, 'month', { goal: 12, step: 1 }, now).points;
    expect(month).toHaveLength(31);
    expect(month[0].label).toBe('1');
    expect(month[14].when).toBe('today');
    const year = buildGrowth(history, 3, 'year', { goal: 12, step: 1 }, now);
    expect(year.points).toHaveLength(13);
    expect(year.points[11].value).toBeCloseTo(14 / 15); // December's 14 glasses over its 15 days so far
    expect(year.points[12].label).toBe('Jan');
  });
});
