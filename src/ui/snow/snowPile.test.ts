import { describe, expect, it } from 'vitest';
import { depthAt, FILL_MS } from '@/ui/snow/snowPile';

const COLS = 225;
const shape = (limit: number, snowed: number) => Array.from({ length: COLS }, (_, col) => depthAt(col, limit, snowed));

describe('the drifts', () => {
  it('lie in waves once full: crests at the limit, hollows well under it', () => {
    const full = shape(10, FILL_MS);
    expect(Math.max(...full)).toBe(10);
    expect(Math.min(...full)).toBeLessThanOrEqual(4);
    expect(Math.min(...full)).toBeGreaterThan(0);
  });

  it('start in patches, not as one level line', () => {
    const first = shape(6, 60_000);
    const covered = first.filter((h) => h > 0).length;
    expect(Math.max(...first)).toBe(1);
    expect(covered).toBeGreaterThan(COLS * 0.15);
    expect(covered).toBeLessThan(COLS * 0.6);
  });

  it('never step more than two cells from one column to the next', () => {
    const full = shape(10, FILL_MS);
    expect(full.every((h, col) => !col || Math.abs(h - full[col - 1]) <= 2)).toBe(true);
  });
});
