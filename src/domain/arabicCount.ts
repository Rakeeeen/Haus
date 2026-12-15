/**
 * Arabic counts a thing by its number: one is said alone (ساعة), two has its own form (ساعتين), three to ten take the
 * plural (٣ ساعات) and the rest the singular again (١٥ ساعة). Never a letter standing in for the word.
 */
export interface ArabicNoun { one: string; two: string; few: string; many: string }

const noun = (one: string, two: string, few: string, many: string = one): ArabicNoun => ({ one, two, few, many });

export const HOUR = noun('ساعة', 'ساعتين', 'ساعات');
export const MINUTE = noun('دقيقة', 'دقيقتين', 'دقايق');
export const DAY = noun('يوم', 'يومين', 'أيام');
export const MONTH = noun('شهر', 'شهرين', 'شهور');
export const SESSION = noun('جلسة', 'جلستين', 'جلسات');
export const GLASS = noun('كوباية', 'كوبايتين', 'كوبايات');
export const TASK = noun('تاسك', 'تاسكين', 'تاسكات');

export function arabicCount(n: number, thing: ArabicNoun): string {
  if (n === 1) return thing.one;
  if (n === 2) return thing.two;
  const rest = n % 100;
  return `${n} ${Number.isInteger(n) && rest >= 3 && rest <= 10 ? thing.few : thing.many}`;
}

/** Minutes as they are said: "ساعتين ونص", "ساعة و20 دقيقة", "45 دقيقة". */
export function arabicDuration(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (!hours) return arabicCount(minutes, MINUTE);
  const whole = arabicCount(hours, HOUR);
  if (!minutes) return whole;
  if (minutes === 30) return `${whole} ونص`;
  if (minutes === 15) return `${whole} وربع`;
  return `${whole} و${arabicCount(minutes, MINUTE)}`;
}

/** A day's focus as it is said and shown: the part that stands large (`lead`) and the words after it (`tail`). */
export interface SpokenFocus { lead: string; tail: string }

// The parts of an hour Egypt says by name, each a minute count and how it follows the hour.
const PARTS: [number, string][] = [[0, ''], [15, 'وربع'], [20, 'وتلت'], [30, 'ونص'], [40, 'إلا تلت'], [45, 'إلا ربع'], [60, '']];
const SHORT: Record<number, string> = { 15: 'ربع', 20: 'تلت', 30: 'نص', 45: 'تلت ارباع' };

/**
 * Minutes of focus the way Egypt says them, never a letter for the unit: under an hour the minutes ("٢٥ دقيقة", "نص
 * ساعة"); from an hour, the hour and the nearest part of it ("٦ ونص", "ساعتين إلا ربع", "٣ ساعات").
 */
export function spokenFocus(total: number): SpokenFocus {
  const minutes = Math.max(0, Math.round(total));
  if (minutes === 0) return { lead: '0', tail: '' };
  if (minutes < 60) {
    if (SHORT[minutes]) return { lead: SHORT[minutes], tail: 'ساعة' };
    if (minutes <= 2) return { lead: arabicCount(minutes, MINUTE), tail: '' };
    return { lead: String(minutes), tail: arabicCount(minutes, MINUTE).split(' ')[1] };
  }
  const within = minutes % 60;
  const [part, said] = PARTS.reduce((best, p) => (Math.abs(p[0] - within) < Math.abs(best[0] - within) ? p : best));
  const hours = Math.floor(minutes / 60) + (part >= 40 ? 1 : 0);
  if (hours <= 2) return { lead: arabicCount(hours, HOUR), tail: said };
  return { lead: String(hours), tail: said || arabicCount(hours, HOUR).split(' ')[1] };
}

/** `spokenFocus` on one line. */
export const spokenFocusLine = (total: number): string => {
  const { lead, tail } = spokenFocus(total);
  return tail ? `${lead} ${tail}` : lead;
};
