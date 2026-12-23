/**
 * The line at the top of Home has two states: a greeting for the part of the day (`constants/greetings`), and, in the quarter
 * of an hour before a prayer, a countdown to it in three steps: 15, 10, 5. Everything follows today's real prayer times.
 */
import { arabicCount, MINUTE } from '@/domain/arabicCount';
import { getDayMoments, getDayPhase, type DayPhase, type PrayerTimes } from '@/domain/devotion/prayer';

export type Period = 'lateNight' | 'dawn' | 'morning' | 'noon' | 'afternoon' | 'golden' | 'evening' | 'night' | 'friday';

const PERIOD_OF: Record<DayPhase, Period> = {
  deepNight: 'lateNight', fajrHour: 'dawn', morning: 'morning', hunting: 'morning', midday: 'noon', push: 'afternoon',
  birdsHome: 'afternoon', goldenHour: 'golden', dusk: 'evening', ishaNear: 'night', night: 'night',
};

/** The daytime parts that are Friday's own on a Friday. */
const FRIDAY_PARTS: readonly Period[] = ['morning', 'noon', 'afternoon'];
/** The parts that get the winter lines too. */
const WINTER_PARTS: readonly Period[] = ['lateNight', 'dawn', 'evening', 'night'];
const WINTER_MONTHS = [11, 0, 1];

export function periodOf(times: PrayerTimes | undefined, now: Date = new Date()): Period {
  const period = PERIOD_OF[getDayPhase(times, now)];
  return now.getDay() === 5 && FRIDAY_PARTS.includes(period) ? 'friday' : period;
}

/** The lines `period` draws from, with a key naming that pile (its own shuffle, so nothing repeats within it). */
export function poolFor<T>(lines: Record<Period | 'winter' | 'anytime', readonly T[]>, period: Period, now: Date = new Date()): { key: string; pool: T[] } {
  const winter = WINTER_PARTS.includes(period) && WINTER_MONTHS.includes(now.getMonth());
  return {
    key: winter ? `${period}+winter` : period,
    pool: [...lines[period], ...lines.anytime, ...(winter ? lines.winter : [])],
  };
}

type Prayer = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';
export interface Countdown { prayer: Prayer; minutes: 15 | 10 | 5 }

const MIN = 60_000;

/** The prayer at most 15 minutes away, and which of the three steps it is in; null otherwise (and until the times are known). */
export function prayerCountdown(times: PrayerTimes | undefined, now: Date = new Date()): Countdown | null {
  if (!times?.Fajr) return null;
  const { fajr, dhuhr, asr, maghrib, isha } = getDayMoments(times, now);
  const prayers: ReadonlyArray<readonly [Prayer, number]> = [['Fajr', fajr], ['Dhuhr', dhuhr], ['Asr', asr], ['Maghrib', maghrib], ['Isha', isha]];
  for (const [prayer, at] of prayers) {
    const left = at - now.getTime();
    if (left <= 0 || left > 15 * MIN) continue;
    return { prayer, minutes: left > 10 * MIN ? 15 : left > 5 * MIN ? 10 : 5 };
  }
  return null;
}

const PRAYER_WORDS: Record<Prayer, readonly [string, string]> = {
  Fajr: ['Fajr', 'الفجر'], Dhuhr: ['Dhuhr', 'الضهر'], Asr: ['Asr', 'العصر'], Maghrib: ['Maghrib', 'المغرب'], Isha: ['Isha', 'العشا'],
};

/** The words around the countdown's number: `before` 15 `unit` `after` and then the name. Friday's noon prayer is Jumu'ah. */
export function countdownWords({ prayer, minutes }: Countdown, lang: 'en' | 'ar', now: Date = new Date()): { before: string; unit: string; after: string } {
  const jumuah = prayer === 'Dhuhr' && now.getDay() === 5;
  const [en, ar] = jumuah ? ['Jumu’ah', 'الجمعة'] : PRAYER_WORDS[prayer];
  if (lang === 'en') return { before: `${en} in `, unit: 'minutes', after: ', ' };
  return { before: 'فاضل ', unit: arabicCount(minutes, MINUTE).split(' ')[1], after: ` على ${ar} يا ` };
}
