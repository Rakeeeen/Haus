import { arabicCount, HOUR, MINUTE } from '@/domain/arabicCount';

/** A time of day the way Egypt says it, to the nearest five minutes: "3 وتلت الفجر", "11 إلا ربع الصبح". */

const AFTER: Record<number, string> = { 0: '', 5: ' و5', 10: ' و10', 15: ' وربع', 20: ' وتلت', 25: ' ونص إلا 5', 30: ' ونص', 35: ' ونص و5' };
const BEFORE: Record<number, string> = { 40: ' إلا تلت', 45: ' إلا ربع', 50: ' إلا 10', 55: ' إلا 5' };

const partOfDay = (hour: number): string => {
  if (hour >= 3 && hour < 6) return 'الفجر';
  if (hour >= 6 && hour < 12) return 'الصبح';
  if (hour >= 12 && hour < 15) return 'الضهر';
  if (hour >= 15 && hour < 18) return 'العصر';
  return 'بالليل';
};

export function arabicClock(date: Date): string {
  const total = Math.round((date.getHours() * 60 + date.getMinutes()) / 5) * 5;
  const hour = Math.floor(total / 60) % 24;
  const minute = total % 60;
  const said = minute >= 40 ? (hour + 1) % 24 : hour;
  return `${said % 12 || 12}${minute >= 40 ? BEFORE[minute] : AFTER[minute]} ${partOfDay(hour)}`;
}

/** A length of time as figure and word pairs, never a letter for a unit: the figure can be drawn large. */
export interface TimePart { figure: string; word: string }

/** One is the word alone and two has its own word, as Arabic counts: "ساعة", "ساعتين", "5 ساعات". */
const partOf = (n: number, thing: typeof HOUR): TimePart => {
  const said = arabicCount(n, thing);
  const [figure, ...rest] = said.split(' ');
  return rest.length ? { figure, word: rest.join(' ') } : { figure: '', word: said };
};

export function arabicTimeParts(total: number): TimePart[] {
  const hours = Math.floor(total / 60);
  const minutes = Math.round(total % 60);
  return [...(hours ? [partOf(hours, HOUR)] : []), ...(minutes || !hours ? [partOf(minutes, MINUTE)] : [])];
}
