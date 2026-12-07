/**
 * Arithmetic inside an Arabic sentence ("24 × 60 × 60", "T(n) = 2·T(n−1) + 1") is turned around by the browser's
 * right-to-left ordering: the numbers come out in reverse. Each run of numbers joined by operators is wrapped in
 * Unicode's left-to-right isolate (LRI … PDI), so it reads as written and the sentence around it stays Arabic.
 */
const TOKEN = '[0-9A-Za-z.,!^()·⁰¹²³⁴⁵⁶⁷⁸⁹]+';
const OPERATOR = '\\s*[×÷+\\-−=≈/]\\s*';
const MATH_RUN = new RegExp(`${TOKEN}(?:${OPERATOR}${TOKEN})+`, 'g');

export function isolateMath(text: string): string {
  return text.replace(MATH_RUN, (run) => `⁦${run}⁩`);
}
