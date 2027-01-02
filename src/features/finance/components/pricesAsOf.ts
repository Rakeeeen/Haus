import { clock12 } from '@/domain/clock';
import { byLang } from '@/lib/i18n';
import { locale } from '@/lib/lang';

/** When the prices were fetched, as "2026-10-28 6:10 AM". */
export const pricesAsOf = (epochMs: number): string => {
  const d = new Date(epochMs), two = (n: number) => String(n).padStart(2, '0');
  return byLang(
    `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${clock12(d)}`,
    `${d.toLocaleDateString(locale(), { day: 'numeric', month: 'long' })}، ${clock12(d)}`,
  );
};
