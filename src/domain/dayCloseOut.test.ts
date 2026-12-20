import { describe, expect, it } from 'vitest';
import { closeFocusNight, closeWaterDay } from '@/domain/dayCloseOut';

const monday = new Date('2026-11-09T12:00:00').toDateString();
const sunday = new Date('2026-11-08T12:00:00').toDateString();

describe('closeWaterDay', () => {
  it('archives the day and zeroes the counter', () => {
    expect(closeWaterDay({ closed: sunday, glasses: 7, history: {} }, monday)).toEqual({ closed: monday, glasses: 0, history: { [monday]: 7 } });
  });

  it('does not close the same day twice', () => {
    expect(closeWaterDay({ closed: monday, glasses: 2, history: {} }, monday)).toBeNull();
  });

  it('never goes back to an older day (a device with old prayer times)', () => {
    expect(closeWaterDay({ closed: monday, glasses: 2, history: {} }, sunday)).toBeNull();
  });
});

describe('closeFocusNight', () => {
  const seed = Array.from({ length: 7 }, () => ({ sessions: 0, minutes: 0 }));
  const week = seed.map((day, i) => (i === 0 ? { sessions: 2, minutes: 130 } : day));

  it('adds the night\'s focus to its day\'s history, zeroes the slot, and keeps today\'s own sessions in the count', () => {
    const history = { [monday]: { sessions: 3, minutes: 90 } };
    const next = closeFocusNight({ closed: sunday, sessions: 3, week, history }, { key: monday, dayIndex: 0 }, seed);
    expect(next).toMatchObject({ closed: monday, sessions: 1, history: { [monday]: { sessions: 5, minutes: 220 } } });
    expect(next?.week?.[0]).toEqual({ sessions: 0, minutes: 0 });
  });

  it('only notes the day when there was no night focus', () => {
    expect(closeFocusNight({ closed: sunday, sessions: 4, week: seed, history: {} }, { key: monday, dayIndex: 0 }, seed)).toEqual({ closed: monday });
  });

  it('does not close the same night twice', () => {
    expect(closeFocusNight({ closed: monday, sessions: 2, week, history: {} }, { key: monday, dayIndex: 0 }, seed)).toBeNull();
  });
});
