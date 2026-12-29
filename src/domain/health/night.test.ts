import { describe, expect, it } from 'vitest';
import { usualNight, wokeAt } from '@/domain/health/night';
import type { Night, Watch } from '@/domain/health/watch';

const night = (day: number, from: string, to: string, asleep = 420): Night => {
  const bed = new Date(`2026-12-${day}T${from}:00`);
  if (bed.getHours() >= 12) bed.setDate(bed.getDate() - 1);
  return { start: bed.toISOString(), end: new Date(`2026-12-${day}T${to}:00`).toISOString(), asleep, stages: [] };
};
const watch = (nights: Night[]): Watch => ({ readAt: '', days: {}, nights });

describe('his night, from the watch (SPEC 10.4)', () => {
  const nights = [night(14, '23:30', '07:00'), night(13, '00:30', '08:00'), night(12, '23:00', '06:30'), night(11, '01:00', '07:30'), night(10, '00:00', '07:00'),
    night(12, '14:00', '15:00', 55)];

  it('is the middle of his recent nights, naps left out, across midnight', () => {
    expect(usualNight(watch(nights), '2026-12-15')).toEqual({ bed: 0, wake: 7 });
  });
  it('is judged from the nights before a day, and needs a few of them', () => {
    expect(usualNight(watch(nights), '2026-12-11')).toBeNull();
    expect(usualNight(watch(nights.slice(0, 4)), '2026-12-15')).toBeNull();
    expect(usualNight(null, '2026-12-15')).toBeNull();
  });
  it('wakes when the watch says he woke today, else at his usual hour', () => {
    const now = new Date('2026-12-15T11:00:00');
    expect(wokeAt(watch([night(15, '02:00', '09:15'), ...nights]), now)).toBe(new Date('2026-12-15T09:15:00').getTime());
    expect(wokeAt(watch(nights), now)).toBe(new Date('2026-12-15T07:00:00').getTime());
    expect(wokeAt(watch([]), now)).toBeNull();
  });
});
