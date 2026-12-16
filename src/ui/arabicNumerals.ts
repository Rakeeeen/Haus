import { currentLang, type Lang } from '@/lib/lang';

/**
 * Arabic writes its digits, each at its own width, in Thmanyah's own ٠-٩ where Latin lights squares (the clocks, the glass count, the date tile), and marks the clock's colon and the count's climb with eight-pointed stars, the khatam of the tiled walls.
 */
export const drawsNumerals = (lang: Lang = currentLang()): boolean => lang === 'ar';

/** The face the digits are set in ("Haus Digits", global.css: 0-9 come out ٠-٩), and the share of its size they stand. */
export const NUMERAL_FONT = '"Haus Digits", "Thmanyah Serif Text", serif';
export const NUMERAL_RISE = 0.74;
/** Where ٠ (a small diamond, not a full-height figure) has its middle: this share of the digits' height above the line. Measured in Thmanyah bold. */
export const NUMERAL_ZERO_MIDDLE = 0.463;

/** How far each of ٠-٩ advances, in its own size (measured from Thmanyah's bold): the digits are not all one width. */
const ADVANCE = [0.316, 0.233, 0.428, 0.581, 0.457, 0.497, 0.436, 0.525, 0.525, 0.537];

/**
 * Where each of ٠-٩'s ink begins and ends within its slot, in its own size (measured likewise): the room either side differs. ٤'s ink runs
 * past its advance, so its slot is its ink's width and the glyph is centred in it.
 */
const INK: readonly (readonly [number, number])[] = [
  [0.038, 0.279], [0.038, 0.196], [0.038, 0.42], [0.038, 0.57], [0.07, 0.489],
  [0.038, 0.459], [0.02, 0.419], [0.017, 0.508], [0.018, 0.509], [0.038, 0.52],
];

/** The width a digit takes standing `height` tall, and a run of digits side by side. */
export const numeralWidth = (digit: string, height: number): number => ((ADVANCE[Number(digit)] ?? ADVANCE[0]) * height) / NUMERAL_RISE;
/** The widest digit's width standing `height` tall: one slot every digit of a running clock can share, so the clock
 *  keeps its size as its digits turn (a ١ is under half a ٣). */
export const widestNumeral = (height: number): number => (Math.max(...ADVANCE) * height) / NUMERAL_RISE;
export const numeralsWidth = (text: string, height: number): number => [...text].reduce((sum, digit) => sum + numeralWidth(digit, height), 0);

/** Where each digit of `text` starts, set side by side from `x`. */
export const numeralStarts = (text: string, height: number, x = 0): number[] => {
  let at = x;
  return [...text].map((digit) => { const start = at; at += numeralWidth(digit, height); return start; });
};

/** Where the ink of a run of digits standing `height` tall starts and ends, measured from the run's start. */
export const numeralInk = (text: string, height: number): [number, number] => {
  const size = height / NUMERAL_RISE;
  const starts = numeralStarts(text, height);
  const ink = (i: number) => INK[Number(text[i])] ?? INK[0];
  return [starts[0] + ink(0)[0] * size, starts[text.length - 1] + ink(text.length - 1)[1] * size];
};

/** The eight-pointed star centred on `cx`, `cy` with its points `r` out: two squares, one turned an eighth. */
export const starPoints = (cx: number, cy: number, r: number): string =>
  Array.from({ length: 16 }, (_, k) => {
    const reach = k % 2 ? r * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8) : r;
    const angle = (Math.PI / 8) * k - Math.PI / 2;
    return `${(cx + reach * Math.cos(angle)).toFixed(2)},${(cy + reach * Math.sin(angle)).toFixed(2)}`;
  }).join(' ');
