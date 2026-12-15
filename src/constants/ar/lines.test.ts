import { describe, expect, it } from 'vitest';
import { AR_BLESSINGS, AR_CHEERS, AR_LINE_POOL } from '@/constants/ar/lines';
import { LINE_POOL } from '@/domain/linePool';
import { CHEERS } from '@/domain/work/cheers';

describe('the Arabic lines', () => {
  it('match the English ones line for line', () => {
    const counts = (pool: Record<string, readonly unknown[]>) => Object.entries(pool).map(([phase, lines]) => [phase, lines.length]);
    expect(counts(AR_LINE_POOL)).toEqual(counts(LINE_POOL));
    expect([AR_CHEERS.length, AR_BLESSINGS.length]).toEqual([CHEERS.length, 3]);
  });
});
