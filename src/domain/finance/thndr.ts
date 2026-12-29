import type { ThndrEntry } from '@/domain/finance/types';

// Thndr's share of the Future fund: a reading is what it holds at a moment (one is saved each time the figure is
// changed by hand), and the latest is what it holds now.

const byTimeAsc = (a: ThndrEntry, b: ThndrEntry) => a.timestamp.localeCompare(b.timestamp);

/** The readings oldest first. */
export const thndrSeries = (entries: ThndrEntry[]): ThndrEntry[] => [...entries].sort(byTimeAsc);

/** What Thndr holds now; 0 before the first reading. */
export function currentThndrValue(entries: ThndrEntry[]): number {
  const series = thndrSeries(entries);
  return series[series.length - 1]?.value ?? 0;
}
