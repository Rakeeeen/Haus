import { arabicCount, MINUTE } from '@/domain/arabicCount';
import { byLang } from '@/lib/i18n';

const minutes = (n: number) => arabicCount(n, MINUTE);

/** The line under the clock: what this stretch is, and the break a package gives after it. */
export function sessionCaption(mode: 'focus' | 'break', { focus, rest, packageBreak }: { focus: number; rest: number; packageBreak: number | null }): string {
  if (mode === 'break') return byLang(`${rest}m health break`, `راحة ${minutes(rest)}`);
  if (packageBreak === null) return byLang(`${focus}m focus session`, `جلسة تركيز ${minutes(focus)}`);
  return byLang(`${focus}m focus · ${packageBreak}m break`, `تركيز ${minutes(focus)} · راحة ${minutes(packageBreak)}`);
}
