import { describe, expect, it } from 'vitest';
import { closedFocusDayKey, closedWaterDayKey, focusCloseOut, focusDayIndex, focusNightCloseOut, isFocusNightLockedFor, isWaterClosedFor, lastIsha } from '@/domain/dayRules';

const times = { Fajr: '04:00', Sunrise: '05:30', Dhuhr: '12:00', Asr: '15:00', Maghrib: '18:30', Isha: '19:45' };
const at = (hhmm: string, day = '2026-11-09') => new Date(`${day}T${hhmm}:00`); // 2026-11-09 is a Monday
const key = (day: string) => new Date(`${day}T12:00:00`).toDateString();

describe('isWaterClosedFor', () => {
  it('keeps Hamed on Maghrib → Fajr', () => {
    expect(isWaterClosedFor('owner', times, at('18:30'))).toBe(true);
    expect(isWaterClosedFor('owner', times, at('12:00'))).toBe(false);
  });
  it('closes a guest at midnight and reopens at Fajr, not at Maghrib', () => {
    expect(isWaterClosedFor('guest', times, at('00:00'))).toBe(true);
    expect(isWaterClosedFor('guest', times, at('03:59'))).toBe(true);
    expect(isWaterClosedFor('guest', times, at('04:00'))).toBe(false);
    expect(isWaterClosedFor('guest', times, at('18:30'))).toBe(false);
    expect(isWaterClosedFor('guest', times, at('23:59'))).toBe(false);
  });
});

describe('isFocusNightLockedFor', () => {
  it('keeps Hamed on Isha → Fajr', () => {
    expect(isFocusNightLockedFor('owner', times, at('19:45'))).toBe(true);
    expect(isFocusNightLockedFor('owner', times, at('19:00'))).toBe(false);
  });
  it('locks a guest from midnight to Fajr only', () => {
    expect(isFocusNightLockedFor('guest', times, at('00:30'))).toBe(true);
    expect(isFocusNightLockedFor('guest', times, at('04:30'))).toBe(false);
    expect(isFocusNightLockedFor('guest', times, at('21:00'))).toBe(false);
  });
});

describe('closedWaterDayKey', () => {
  it('is Hamed\'s Maghrib rule: today after Maghrib, yesterday before it', () => {
    expect(closedWaterDayKey('owner', times, at('20:00'))).toBe(key('2026-11-09'));
    expect(closedWaterDayKey('owner', times, at('10:00'))).toBe(key('2026-11-08'));
  });
  it('is always yesterday for a guest, whatever the hour', () => {
    expect(closedWaterDayKey('guest', times, at('00:05'))).toBe(key('2026-11-08'));
    expect(closedWaterDayKey('guest', times, at('23:50'))).toBe(key('2026-11-08'));
  });
});

describe('closedFocusDayKey', () => {
  it('is today for Hamed from Isha to midnight, and yesterday from midnight to Fajr', () => {
    expect(closedFocusDayKey('owner', times, at('19:45'))).toBe(key('2026-11-09'));
    expect(closedFocusDayKey('owner', times, at('23:59'))).toBe(key('2026-11-09'));
    expect(closedFocusDayKey('owner', times, at('00:30'))).toBe(key('2026-11-08'));
    expect(closedFocusDayKey('owner', times, at('03:59'))).toBe(key('2026-11-08'));
  });
  it('is always yesterday for a guest', () => {
    expect(closedFocusDayKey('guest', times, at('00:30'))).toBe(key('2026-11-08'));
  });
  it('crosses a month boundary', () => {
    expect(closedFocusDayKey('owner', times, at('01:00', '2026-12-01'))).toBe(key('2026-11-30'));
  });
});

describe('focusCloseOut', () => {
  it('is due for Hamed only from Isha, and closes today', () => {
    expect(focusCloseOut('owner', times, at('19:00')).due).toBe(false);
    expect(focusCloseOut('owner', times, at('19:45'))).toEqual({ due: true, key: key('2026-11-09'), dayIndex: 0 });
  });
  it('is due for a guest all day once the day has turned, and closes yesterday', () => {
    expect(focusCloseOut('guest', times, at('00:01'))).toEqual({ due: true, key: key('2026-11-08'), dayIndex: 6 }); // Sunday's slot
    expect(focusCloseOut('guest', times, at('15:00'))).toEqual({ due: true, key: key('2026-11-08'), dayIndex: 6 });
  });
  it('closes the right slot across a month boundary', () => {
    expect(focusCloseOut('guest', times, at('00:10', '2026-12-01'))).toMatchObject({ key: key('2026-11-30'), dayIndex: 0 });
  });
});

describe('focusDayIndex', () => {
  it('is today\'s slot by day, and the closed day\'s all night', () => {
    expect(focusDayIndex('owner', times, at('12:00'))).toBe(0); // Monday
    expect(focusDayIndex('owner', times, at('22:00'))).toBe(0);
    expect(focusDayIndex('owner', times, at('00:30', '2026-11-10'))).toBe(0); // Tuesday's small hours are still Monday's
    expect(focusDayIndex('owner', times, at('04:30', '2026-11-10'))).toBe(1);
  });
});

describe('focusNightCloseOut', () => {
  it('is due from Fajr, and closes yesterday', () => {
    expect(focusNightCloseOut(times, at('03:59')).due).toBe(false);
    expect(focusNightCloseOut(times, at('04:00'))).toEqual({ due: true, key: key('2026-11-08'), dayIndex: 6 });
    expect(focusNightCloseOut(times, at('15:00')).due).toBe(true);
  });
});

describe('the latest Isha (SPEC 11.8)', () => {
  const times = { Isha: '18:30' };
  it('is today’s once it has passed, else yesterday’s', () => {
    expect(lastIsha(times, new Date('2026-12-15T19:00:00'))).toBe(new Date('2026-12-15T18:30:00').getTime());
    expect(lastIsha(times, new Date('2026-12-15T09:00:00'))).toBe(new Date('2026-12-14T18:30:00').getTime());
  });
});
