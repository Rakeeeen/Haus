import { describe, expect, it } from 'vitest';
import { shiftDay } from '@/domain/health/log';
import { recoveryOf } from '@/domain/health/recovery';
import type { Watch } from '@/domain/health/watch';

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
