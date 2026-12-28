import { tr } from '@/lib/i18n';
import { locale } from '@/lib/lang';
/** What the Home date tile shows: today's day of the month and the month's name. */

export interface DateParts {
  /** 1–31 */
  day: number;
  /** "October" */
  monthName: string;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

export function getDateParts(now: Date = new Date()): DateParts {
  return { day: now.getDate(), monthName: tr(MONTH_NAMES[now.getMonth()]) };
}

/**
 * The same day in the Hijri calendar (Umm al-Qura, the browser's own). `shift` moves it by the days Egypt's sighting
 * stands from it (`hijriShiftFor`).
 */
export function getHijriParts(shift: number, now: Date = new Date()): DateParts {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + shift, 12);
  const part = (language: string, options: Intl.DateTimeFormatOptions, type: 'day' | 'month'): string =>
    // Set on the locale, not written after it: the app's own tag may already carry an extension (ar-EG-u-nu-latn).
    new Intl.DateTimeFormat(new Intl.Locale(language, { calendar: 'islamic-umalqura', numberingSystem: 'latn' }).toString(), options)
      .formatToParts(day).find((p) => p.type === type)!.value;
  return { day: Number(part('en', { day: 'numeric' }, 'day')), monthName: part(locale(), { month: 'long' }, 'month') };
}

/** The shift that makes the calculated calendar read `egyptDay` today, the day of the month Egypt announces; null if none within two days does. */
export function hijriShiftFor(egyptDay: number, now: Date = new Date()): number | null {
  return [0, 1, -1, 2, -2].find((shift) => getHijriParts(shift, now).day === egyptDay) ?? null;
}
