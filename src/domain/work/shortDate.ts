import { locale } from '@/lib/lang';
import { parseDayKey } from '@/domain/work/tasks';

/** "9 Nov" (and the year, when it is not this one) for a "YYYY-MM-DD". */
export function shortDate(key: string | null, now: Date = new Date()): string {
  if (!key) return '';
  const date = parseDayKey(key);
  return date.toLocaleDateString(locale(), { day: 'numeric', month: 'short', ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) });
}
