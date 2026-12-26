import { shiftDay } from '@/domain/health/log';
import { tr } from '@/lib/i18n';
import { locale } from '@/lib/lang';

/** A day as the page names it: today, yesterday, or its weekday and date. */
export function dayTitle(day: string, today: string): string {
  if (day === today) return tr('Today');
  if (day === shiftDay(today, -1)) return tr('Yesterday');
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
}
