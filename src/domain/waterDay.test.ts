import { describe, expect, it } from 'vitest';
import { markFasting } from '@/domain/fasting';
import { dayTally, waterPhase } from '@/domain/waterDay';

const at = (date: number, hour: number) => new Date(2026, 11, date, hour);
const times = { Fajr: '05:00', Sunrise: '06:30', Dhuhr: '12:00', Asr: '14:30', Maghrib: '17:00', Isha: '18:30' };
const key = (date: number) => at(date, 12).toDateString();
const phase = (date: number, hour: number, fasting = {}) => waterPhase('owner', times, fasting, at(date, hour));
const fast = markFasting({}, true, at(20, 9));

describe('the water day', () => {
  it('is open from Fajr to Maghrib, then belongs to the day that closed', () => {
    expect(phase(20, 10)).toEqual({ open: true, dayKey: key(20), late: false, fasting: false });
    expect(phase(20, 20)).toEqual({ open: false, dayKey: key(20), late: true, fasting: false });
    expect(phase(21, 2)).toEqual({ open: false, dayKey: key(20), late: true, fasting: false });
  });

  it('turns around for a fast: shut till Maghrib, open all night, every glass on the fasted day', () => {
    expect(phase(20, 10, fast)).toEqual({ open: false, dayKey: key(20), late: false, fasting: true });
    expect(phase(20, 17, fast)).toEqual({ open: true, dayKey: key(20), late: true, fasting: false });
    expect(phase(21, 4, fast)).toEqual({ open: true, dayKey: key(20), late: true, fasting: false });
    expect(phase(21, 6, fast)).toMatchObject({ open: true, dayKey: key(21), late: false });
  });

  it('opens the night before a fast too, for the meal before it', () => {
    expect(phase(19, 22, fast)).toEqual({ open: true, dayKey: key(19), late: true, fasting: false });
  });

  it('counts the night’s glasses with the day’s', () => {
    const tally = { glasses: 1, history: { [key(20)]: 4 } };
    expect(dayTally(tally, phase(20, 20, fast))).toBe(5);
    expect(dayTally(tally, phase(20, 10))).toBe(1);
  });
});
