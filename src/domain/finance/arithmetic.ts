/**
 * A sum of + − * /, brackets, decimals and a leading sign, read by a small parser (never `eval`). NaN when the text isn't
 * a complete sum.
 */
interface Cursor { text: string; at: number }

const take = (c: Cursor, any: string): string | null => (any.includes(c.text[c.at] ?? ' ') ? c.text[c.at++] : null);

function number(c: Cursor): number {
  const start = c.at;
  while (/[0-9.]/.test(c.text[c.at] ?? '')) c.at++;
  const token = c.text.slice(start, c.at);
  return /^(\d+\.?\d*|\.\d+)$/.test(token) ? parseFloat(token) : NaN;
}

function factor(c: Cursor): number {
  const sign = take(c, '+-');
  if (sign) return sign === '-' ? -factor(c) : factor(c);
  if (!take(c, '(')) return number(c);
  const inner = expression(c);
  return take(c, ')') ? inner : NaN;
}

function term(c: Cursor): number {
  let value = factor(c);
  for (let op = take(c, '*/'); op; op = take(c, '*/')) value = op === '*' ? value * factor(c) : value / factor(c);
  return value;
}

function expression(c: Cursor): number {
  let value = term(c);
  for (let op = take(c, '+-'); op; op = take(c, '+-')) value = op === '+' ? value + term(c) : value - term(c);
  return value;
}

export function sumOf(text: string): number {
  const cursor = { text, at: 0 };
  const result = text ? expression(cursor) : NaN;
  return cursor.at === text.length && Number.isFinite(result) ? Math.round(result * 1e6) / 1e6 : NaN;
}
