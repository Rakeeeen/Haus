import { sumOf } from '@/domain/finance/arithmetic';
import { toLatinDigits } from '@/lib/digits';
import { byLang } from '@/lib/i18n';
/** An amount with thousands separators, piastres kept when there are any: 500.5 → "500.50", 1520 → "1,520". */
export function formatAmount(n: number): string {
  const digits = Number.isInteger(Math.round(n * 100) / 100) ? 0 : 2;
  // The same marks in both languages: Thmanyah has no ٬ or ٫, and a borrowed glyph opens a gap inside the number.
  return n.toLocaleString('en-EG', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/** Egyptian pounds, never rounded to whole ones. In Arabic the word «جنيه», not «ج.م»: Thmanyah draws that dot as a square
 *  at the letters' middle, where it reads as a zero ("ج٠م"). For a market-priced estimate (gold, Thndr) pass `Math.round(value)`. */
export function formatEGP(n: number): string {
  return byLang(`${formatAmount(n)} EGP`, `\u2066${formatAmount(n)}\u2069 جنيه`);
}

/**
 * What a money field keeps of what was typed: Arabic digits (٠١٢٣٤٥٦٧٨٩, and the Persian ۰۱۲…) become 0–9, the Arabic decimal and
 * thousands marks (٫ ٬ ،) become . and ,, and anything that can't be part of a sum (letters in either script) is dropped.
 */
export function normalizeAmountText(text: string): string {
  return toLatinDigits(text)
    .replace(/\u066B/g, '.')
    .replace(/[\u066C\u060C]/g, ',')
    .replace(/[^0-9+\-*/×÷x().,\s−–]/gi, '');
}

/**
 * An amount typed as arithmetic: "1+1" → 2, "250*3-40" → 710, "(100+50)/3" → 50, "1,200" → 1200.
 * Understands + − × ÷ * /, brackets, decimals and a leading sign. NaN when the text isn't a
 * complete sum (empty, "1+", "abc") — callers treat that like any unparsable number.
 */
export function evalAmount(text: string): number {
  return sumOf(normalizeAmountText(text).replace(/[,\s]/g, '').replace(/[−–]/g, '-').replace(/[×x]/gi, '*').replace(/÷/g, '/'));
}

/** Every amount of `balances`, to the piastre. */
export const toCents = <T extends object>(balances: T): T =>
  Object.fromEntries(Object.entries(balances).map(([key, n]) => [key, Math.round((n as number) * 100) / 100])) as T;

