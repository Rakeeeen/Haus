import { describe, expect, it } from 'vitest';
import { GREETINGS } from '@/constants/greetings';
import { countdownWords, periodOf, poolFor, prayerCountdown } from '@/domain/greeting';

const times = { Fajr: '05:15', Sunrise: '06:45', Dhuhr: '11:55', Asr: '14:40', Maghrib: '17:00', Isha: '18:25' };
/** A time on Wednesday 23 December 2026, or on Friday the 25th. */
const at = (clock: string, day = 23) => new Date(`2026-12-${day}T${clock}:00`);

describe('periodOf', () => {
  it('follows the prayer times through the day', () => {
    const periods = ['02:00', '05:30', '08:00', '12:30', '15:30', '16:30', '17:30', '19:00'].map((c) => periodOf(times, at(c)));
    expect(periods).toEqual(['lateNight', 'dawn', 'morning', 'noon', 'afternoon', 'golden', 'evening', 'night']);
  });

  it('gives Friday’s daytime its own lines, and leaves its night as any other', () => {
    expect(periodOf(times, at('08:00', 25))).toBe('friday');
    expect(periodOf(times, at('19:00', 25))).toBe('night');
  });
});

describe('poolFor', () => {
  it('adds the winter lines to a winter night, under a pile of its own', () => {
    const winter = poolFor(GREETINGS, 'night', at('19:00'));
    expect(winter.key).toBe('night+winter');
    expect(winter.pool).toEqual(expect.arrayContaining([...GREETINGS.winter, ...GREETINGS.night, ...GREETINGS.anytime]));
    expect(poolFor(GREETINGS, 'night', new Date('2026-07-01T20:00:00')).key).toBe('night');
    expect(poolFor(GREETINGS, 'noon', at('12:30')).key).toBe('noon');
  });
});

describe('the lines', () => {
  const all = Object.values(GREETINGS).flat();

  it('all name the person, once, in both languages', () => {
    for (const line of all) for (const text of line) expect(text.split('{name}')).toHaveLength(2);
  });

  it('never ask a question or trail off', () => {
    for (const line of all) for (const text of line) expect(text).not.toMatch(/[?؟…]|\.\./);
  });
});

describe('prayerCountdown', () => {
  const asr = (clock: string) => prayerCountdown(times, at(clock));

  it('steps 15, 10, 5 in the quarter hour before, and is gone at the adhan', () => {
    expect(asr('14:24')).toBeNull();
    expect(asr('14:25')).toEqual({ prayer: 'Asr', minutes: 15 });
    expect(asr('14:29')).toEqual({ prayer: 'Asr', minutes: 15 });
    expect(asr('14:30')).toEqual({ prayer: 'Asr', minutes: 10 });
    expect(asr('14:35')).toEqual({ prayer: 'Asr', minutes: 5 });
    expect(asr('14:39')).toEqual({ prayer: 'Asr', minutes: 5 });
    expect(asr('14:40')).toBeNull();
  });

  it('covers Fajr too, and says nothing before the times are known', () => {
    expect(prayerCountdown(times, at('05:05'))).toEqual({ prayer: 'Fajr', minutes: 10 });
    expect(prayerCountdown(undefined, at('05:05'))).toBeNull();
    expect(prayerCountdown({}, at('05:05'))).toBeNull();
  });
});

describe('countdownWords', () => {
  it('words the unit with the number in Arabic, and names Friday noon Jumu’ah', () => {
    expect(countdownWords({ prayer: 'Asr', minutes: 15 }, 'ar', at('14:25'))).toEqual({ before: 'فاضل ', unit: 'دقيقة', after: ' على العصر يا ' });
    expect(countdownWords({ prayer: 'Asr', minutes: 10 }, 'ar', at('14:30')).unit).toBe('دقايق');
    expect(countdownWords({ prayer: 'Dhuhr', minutes: 5 }, 'en', at('11:52', 25))).toEqual({ before: 'Jumu’ah in ', unit: 'minutes', after: ', ' });
  });
});
