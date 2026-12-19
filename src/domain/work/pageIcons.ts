import { ICON_WORDS_AR } from '@/constants/ar/iconWords';

/**
 * A page's drawn icon is stored as "ph:<name>" (a Phosphor icon, features/work/components/pageIcons.data.json). What isn't written that way is an
 * older page's emoji, shown as it is.
 */
const PREFIX = 'ph:';
export const iconValue = (name: string): string => `${PREFIX}${name}`;
export const drawnIconName = (value: string): string | null => (value.startsWith(PREFIX) ? value.slice(PREFIX.length) : null);

/** One icon of the set: its name, the group it sits under, the words it is found by, and its drawing. */
export type IconRow = readonly [name: string, group: number, words: string, path: string];

/** Arabic as it is typed in a hurry: no marks, one alef, "ه" for "ة", "ي" for "ى", and no "ال". */
const plain = (word: string): string => word
  .toLowerCase()
  .replace(/[\u064B-\u065F\u0670]/g, '')
  .replace(/[أإآ]/g, 'ا')
  .replace(/ة/g, 'ه')
  .replace(/ى/g, 'ي')
  .replace(/^ال(?=..)/, '');

const ARABIC = new Map(Object.entries(ICON_WORDS_AR).map(([word, english]) => [plain(word), english]));

/** What a typed word may stand for: itself, or the English words behind an Arabic one (or one that starts so). */
function meanings(word: string): string[] {
  if (!/[\u0600-\u06FF]/.test(word)) return [word];
  const typed = plain(word);
  const exact = ARABIC.get(typed);
  if (exact) return exact.split(' ');
  return [...ARABIC].filter(([arabic]) => arabic.startsWith(typed)).flatMap(([, english]) => english.split(' '));
}

/** The icons every typed word fits (English or Arabic), those whose name starts with the first one ahead. */
export function searchIcons(rows: readonly IconRow[], query: string): IconRow[] {
  const typed = query.trim().toLowerCase().split(/\s+/).filter(Boolean).map(meanings);
  if (typed.length === 0) return [...rows];
  const fits = (words: string, any: string[]) => any.some((word) => ` ${words}`.includes(` ${word}`));
  const first = (name: string) => (typed[0].some((word) => name.startsWith(word)) ? 0 : 1);
  return rows.filter(([, , words]) => typed.every((any) => fits(words, any))).sort((a, b) => first(a[0]) - first(b[0]));
}
