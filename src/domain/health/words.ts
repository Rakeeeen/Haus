import { arabicClock } from '@/domain/arabicClock';
import { arabicDuration } from '@/domain/arabicCount';
import { hoursAndMinutes } from '@/domain/health/body';
import { byLang, tr } from '@/lib/i18n';
import { locale } from '@/lib/lang';

/** How Health's figures are written in a sentence. */
export const count = (n: number): string => n.toLocaleString('en-US');

/** A clock hour (4.5 is half past four) as a time of day is said. */
export const hourSaid = (hour: number): string => {
  const at = new Date(2000, 0, 1, Math.floor(hour), Math.round((hour % 1) * 60));
  return byLang(at.toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit', hour12: true }), arabicClock(at));
};

/** A length of time: "5 ساعات و34 دقيقة". */
export const spoken = (minutes: number): string => {
  const { h, m } = hoursAndMinutes(minutes);
  return byLang(tr('{h}h {m}m', { h, m }), arabicDuration(Math.round(minutes)));
};
