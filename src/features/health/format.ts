import { arabicClock } from '@/domain/arabicClock';
import { arabicCount, DAY } from '@/domain/arabicCount';
import { byLang, tr } from '@/lib/i18n';
import { locale } from '@/lib/lang';

/** A time of day in a sentence: said the Egyptian way, to five minutes. */
export const clock = (iso: string): string => byLang(new Date(iso).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit', hour12: true }), arabicClock(new Date(iso)));
/** So many days, as they are counted: "يوم", "يومين", "3 أيام". */
export const daysSaid = (n: number): string => byLang(tr('{n} days', { n }), arabicCount(n, DAY));

const dateOf = (day: string): Date => { const [year, month, date] = day.split('-').map(Number); return new Date(year, month - 1, date, 12); };
export const weekdayShort = (day: string): string => dateOf(day).toLocaleDateString(locale(), { weekday: 'short' });
export const weekdayAndDate = (day: string): string => dateOf(day).toLocaleDateString(locale(), { weekday: 'short', day: 'numeric' });
export const monthAndYear = (day: string): string => dateOf(day).toLocaleDateString(locale(), { month: 'long', year: 'numeric' });
export const toStored = (day: string): string => dateOf(day).toDateString();
