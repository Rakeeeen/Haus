import { describe, expect, it } from 'vitest';
import { closeWaterDay } from '@/domain/dayCloseOut';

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
