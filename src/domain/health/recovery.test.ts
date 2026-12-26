import { describe, expect, it } from 'vitest';
import { shiftDay } from '@/domain/health/log';
import { recoveryOf } from '@/domain/health/recovery';
import type { Watch } from '@/domain/health/watch';
import { weekReview } from '@/domain/health/week';

const TODAY = '2026-03-20';
const watch = (today: { resting: number; hrv: number }, earlier = 10): Watch => ({
  readAt: '', nights: [],
  days: { ...Object.fromEntries(Array.from({ length: earlier }, (_, i) => [shiftDay(TODAY, -i - 1), { resting: 60, hrv: 50 }])), [TODAY]: today },
});

describe('how the body has come through', () => {
  it('is tired on a raised resting rate or a fallen variability', () => {
    expect(recoveryOf(watch({ resting: 66, hrv: 50 }), TODAY)).toMatchObject({ level: 'tired', resting: 66, usualResting: 60 });
    expect(recoveryOf(watch({ resting: 60, hrv: 38 }), TODAY)?.level).toBe('tired');
  });
  it('is fresh, or just usual', () => {
    expect(recoveryOf(watch({ resting: 57, hrv: 58 }), TODAY)?.level).toBe('fresh');
    expect(recoveryOf(watch({ resting: 61, hrv: 49 }), TODAY)?.level).toBe('usual');
  });
  it('counts a night much warmer than usual, and carries the figure', () => {
    expect(recoveryOf(watch({ resting: 60, hrv: 50 }), TODAY)?.temp).toBeUndefined();
    const warm = watch({ resting: 60, hrv: 50 });
    warm.days[TODAY].temp = 1.2;
    expect(recoveryOf(warm, TODAY)).toMatchObject({ level: 'tired', temp: 1.2 });
  });
  it('says nothing before a week of his own days', () => {
    expect(recoveryOf(watch({ resting: 66, hrv: 40 }, 6), TODAY)).toBeNull();
  });
});

describe('the week', () => {
  const goals = { budget: 2000, sleep: 420, steps: 8000, glasses: 6 };
  it('picks the one habit furthest off', () => {
    const review = weekReview(() => ({ eaten: 1900, asleep: 400, steps: 3000, glasses: 6 }), goals, TODAY);
    expect(review.focus).toBe('steps');
    expect(review.habits.find((h) => h.habit === 'food')).toMatchObject({ value: 7, share: 1 });
  });
  it('asks for writing first when little was written', () => {
    expect(weekReview((day) => ({ eaten: day === shiftDay(TODAY, -1) ? 1800 : 0, asleep: 420, steps: 8000, glasses: 6 }), goals, TODAY).focus).toBe('log');
  });
  it('has nothing to change in a good week', () => {
    expect(weekReview(() => ({ eaten: 1900, asleep: 430, steps: 9000, glasses: 6 }), goals, TODAY).focus).toBeNull();
  });
});
