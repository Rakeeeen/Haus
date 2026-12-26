import { todayKey } from '@/domain/health/log';
import type { InBody } from '@/domain/health/watch';

/**
 * Reads the figures off the text of a body-composition result, as character recognition gives it. Two ways, the first
 * where it can: the figure beside its name (an InBody sheet; scales are whole numbers, values have a decimal), and then, for
 * a sheet whose names can't be read (a pharmacy machine's Arabic report), the figures that agree with each other and with
 * his height. What can't be told is left out: every figure is checked by him before it is saved.
 */

export type ScanFigures = Partial<Omit<InBody, 'date'>> & { date?: string };

/** What is already known of him, to tell a true reading from a chance one: his height, and the last weight written down. */
export interface Known { heightCm?: number; kg?: number }

const FIELDS: { key: 'kg' | 'muscleKg' | 'fatPercent' | 'bmi' | 'visceral'; label: RegExp; range: readonly [number, number]; whole?: boolean }[] = [
  { key: 'kg', label: /^\s*weight\b/i, range: [30, 250] },
  { key: 'muscleKg', label: /skeletal muscle mass|\bsmm\b/i, range: [10, 70] },
  { key: 'fatPercent', label: /percent body fat|\bpbf\b/i, range: [3, 70] },
  { key: 'bmi', label: /body mass index|\bbmi\b/i, range: [10, 70] },
  { key: 'visceral', label: /visceral fat/i, range: [1, 30], whole: true },
];

const numbersIn = (line: string): string[] => line.match(/\d+(?:[.,]\d+)?/g) ?? [];

function valueNear(lines: string[], at: number, range: readonly [number, number], whole: boolean): number | undefined {
  // The label's own line first, then the two under it, where the bar's value is often set.
  for (const line of lines.slice(at, at + 3)) {
    const found = numbersIn(line)
      .filter((text) => (whole ? !/[.,]/.test(text) : /[.,]\d/.test(text)))
      .map((text) => Number(text.replace(',', '.')))
      .filter((n) => n >= range[0] && n <= range[1]);
    if (found.length) return found[found.length - 1];
  }
  return undefined;
}

/** Arabic and Persian digits as the ones arithmetic knows. */
const plainDigits = (text: string): string => text.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) & 0xf));

/**
 * A date written in Arabic digits, as recognition gives it: day and month come through, the dash is often read as a zero
 * and the year's last figure wrong. So the year is not taken from the reading: it is the latest that puts the day in the past.
 */
function arabicDateIn(text: string, now: Date): string | undefined {
  for (const line of text.split(/\r?\n/)) {
    if (!/[\u0660-\u0669\u06f0-\u06f9]/.test(line)) continue;
    const match = plainDigits(line).match(/(?<!\d)([0-3]\d)[\s\-\u2013.]*0?([01]\d)[\s\-\u2013.]+20\d\d/);
    if (!match) continue;
    const [day, month] = [Number(match[1]), Number(match[2])];
    if (day < 1 || day > 31 || month < 1 || month > 12) continue;
    const inYear = (year: number) => `${year}-${match[2]}-${match[1]}`;
    return inYear(now.getFullYear()) <= todayKey(now) ? inYear(now.getFullYear()) : inYear(now.getFullYear() - 1);
  }
  return undefined;
}

const dateIn = (text: string): string | undefined => {
  const match = text.match(/\b(20\d\d)\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(\d{1,2})\b/);
  return match ? `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}` : undefined;
};

/** The fat pair among `rest`: mass is weight times fat%. Water agrees the same way; a sheet also prints what is not fat. */
function fatOf(rest: number[], all: number[], kg: number) {
  const hasLean = (mass: number) => all.some((n) => Math.abs(n - (kg - mass)) <= 0.15);
  const [fat] = rest
    .filter((percent) => percent >= 3 && percent <= 60)
    .flatMap((percent) => rest.filter((mass) => mass !== percent && mass < kg).map((mass) => ({ percent, mass, off: Math.abs(mass - (kg * percent) / 100) })))
    .filter((pair) => pair.off <= 0.1)
    .map((pair) => ({ ...pair, lean: hasLean(pair.mass) }))
    .sort((x, y) => Number(y.lean) - Number(x.lean) || x.off - y.off);
  return fat && (fat.lean || fat.percent < 45) ? fat : undefined;
}

/** Weight and BMI that fit his height: the height the sheet prints decides to the decimal; his saved one, which may be rounded, roughly. */
function weighings(all: number[], heightCm: number, lastKg: number | undefined) {
  // Nobody's weight moves by a third between one sheet and the next.
  const likely = (n: number) => n >= 35 && n <= 250 && (!lastKg || Math.abs(n - lastKg) <= lastKg * 0.3);
  const heights = [...all.filter((n) => Math.abs(n - heightCm) <= 4).map((cm) => ({ cm, within: 0.15 })), { cm: heightCm, within: 0.6 }];
  return heights.flatMap(({ cm, within }) => all.filter(likely).flatMap((kg) => all
    .map((bmi) => ({ kg, bmi, within, off: Math.abs(bmi - kg / (cm / 100) ** 2) }))
    .filter((pair) => pair.off <= within && pair.bmi !== kg)));
}

/** Weight, fat and muscle told apart by arithmetic. */
function byAgreement(text: string, heightCm: number, lastKg: number | undefined): ScanFigures {
  const all = [...new Set(numbersIn(text).filter((n) => /^\d{1,3}[.,]\d$/.test(n)).map((n) => Number(n.replace(',', '.'))))];
  // Chance can fit one pair; the weighing whose fat and lean figures are on the sheet too is the real one.
  const [best] = weighings(all, heightCm, lastKg)
    .map((pair) => {
      const rest = all.filter((n) => n !== pair.kg && n !== pair.bmi);
      const fat = fatOf(rest, all, pair.kg);
      return { ...pair, rest, fat, rank: fat?.lean ? 0 : fat ? 1 : 2 };
    })
    .sort((a, b) => a.rank - b.rank || a.within - b.within || a.off - b.off);
  if (!best) return {};
  const { kg, bmi, fat, rest } = best;
  const figures: ScanFigures = { kg, bmi };
  if (fat) {
    figures.fatPercent = fat.percent;
    // Skeletal muscle is a little over half of what is not fat.
    const lean = kg - fat.mass;
    const [muscle] = rest
      .filter((n) => n !== fat.percent && n !== fat.mass && n / lean > 0.5 && n / lean < 0.62)
      .sort((a, b) => Math.abs(a / lean - 0.56) - Math.abs(b / lean - 0.56));
    if (muscle !== undefined) figures.muscleKg = muscle;
  }
  // The visceral level is printed after its healthy line, "under 10".
  const visceral = text.match(/(?:^|[<~])[ \t]*10(?:\.0)?(?![\d.])[^\d]{0,14}?(\d{1,2})\.0(?!\d)/m);
  if (visceral) figures.visceral = Number(visceral[1]);
  return figures;
}

export function readInBody(text: string, { heightCm, kg }: Known = {}, now: Date = new Date()): ScanFigures {
  const lines = text.split(/\r?\n/);
  const figures: ScanFigures = heightCm ? byAgreement(text, heightCm, kg) : {};
  for (const field of FIELDS) {
    const at = lines.findIndex((line) => field.label.test(line));
    const value = at >= 0 ? valueNear(lines, at, field.range, field.whole ?? false) : undefined;
    if (value !== undefined) figures[field.key] = value;
  }
  const date = dateIn(text) ?? arabicDateIn(text, now);
  return date ? { ...figures, date } : figures;
}
