import { describe, expect, it } from 'vitest';
import { closeFocusDay, closeWaterDay } from '@/domain/dayCloseOut';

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

describe('closeFocusDay', () => {
  const seed = Array.from({ length: 7 }, () => ({ sessions: 0, minutes: 0 }));
  const week = seed.map((day, i) => (i === 0 ? { sessions: 2, minutes: 50 } : day));

  it('archives the day and zeroes its slot', () => {
    const next = closeFocusDay({ closed: sunday, week, history: {} }, { key: monday, dayIndex: 0 }, seed);
    expect(next).toMatchObject({ closed: monday, sessions: 0, history: { [monday]: { sessions: 2, minutes: 50 } } });
    expect(next?.week?.[0]).toEqual({ sessions: 0, minutes: 0 });
  });

  it('adds to a night session already on that day instead of putting the day over it', () => {
    const history = { [monday]: { sessions: 1, minutes: 25 } };
    expect(closeFocusDay({ closed: sunday, week, history }, { key: monday, dayIndex: 0 }, seed)?.history)
      .toEqual({ [monday]: { sessions: 3, minutes: 75 } });
  });

  it('does not close the same day twice', () => {
    expect(closeFocusDay({ closed: monday, week, history: {} }, { key: monday, dayIndex: 0 }, seed)).toBeNull();
  });
});
