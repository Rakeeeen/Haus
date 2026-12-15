import { AR } from '@/constants/ar';
import { currentLang } from '@/lib/lang';

/** Every line the app can say, written as its English. A line with no Arabic in `constants/ar` fails the typecheck. */
export type Words = keyof typeof AR;

/**
 * The line in the language in use; `{name}` in it is filled from `values`. Where one English word means two things, the key
 * carries which after a bar ("Open|verb"); English shows only what is before it.
 */
export function tr(line: Words, values?: Record<string, string | number>): string {
  const text: string = currentLang() === 'ar' ? AR[line] : line.split('|')[0];
  return values ? text.replace(/\{(\w+)\}/g, (whole, key: string) => String(values[key] ?? whole)) : text;
}

/**
 * A word that is kept in English in the data (a bank, a bucket, a status, "Urgent"), worded for the screen. Anything the
 * dictionary doesn't know — what a person typed — is shown as it is. Never write the result back.
 */
export const trStored = (stored: string): string => (currentLang() === 'ar' && Object.prototype.hasOwnProperty.call(AR, stored) ? AR[stored as Words] : stored);

/** For a whole list or table written in both languages (a pool of lines, say). */
export const byLang = <T,>(en: T, ar: T): T => (currentLang() === 'ar' ? ar : en);

/** A percentage. In Arabic the mark goes to the left of the number; the invisible letter mark before it says so. */
export const percent = (n: number | string): string => byLang(`${n}%`, `\u061C${n}%`);

/** A person's name as shown. The stored one stays as it is; Hamed's is written in Arabic on the Arabic page. */
export const shownName = (name: string): string => byLang(name, name.replace(/\bHamed\b/g, 'حامد'));

