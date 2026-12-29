import { describe, it, expect } from 'vitest';
import { currentThndrValue, thndrSeries } from '@/domain/finance/thndr';
import type { ThndrEntry } from '@/domain/finance/types';

const e = (id: string, value: number, day: number): ThndrEntry => ({ id, value, timestamp: `2026-10-${String(day).padStart(2, '0')}T12:00:00.000Z` });
// Deliberately out of order — stored lists aren't guaranteed to be sorted.
const entries = [e('b', 11000, 10), e('a', 10000, 3), e('c', 9900, 17)];

describe('Thndr readings', () => {
  it('are ordered by time, not by position', () => {
    expect(thndrSeries(entries).map((x) => x.id)).toEqual(['a', 'b', 'c']);
  });
  it('the latest is what it holds now, and nothing before the first', () => {
    expect(currentThndrValue(entries)).toBe(9900);
    expect(currentThndrValue([])).toBe(0);
  });
});
