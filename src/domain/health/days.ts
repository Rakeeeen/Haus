/** Whole days from one `YYYY-MM-DD` to another, later one positive. */
export function daysBetween(from: string, to: string): number {
  const at = (day: string) => { const [year, month, date] = day.split('-').map(Number); return Date.UTC(year, month - 1, date); };
  return Math.round((at(to) - at(from)) / 86_400_000);
}
