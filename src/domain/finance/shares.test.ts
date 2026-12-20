import { describe, expect, it } from 'vitest';
import { logParts, shareOut } from '@/domain/finance/shares';
import { applyMove, moveError, urgentDebtFor, type MoneyMove } from '@/domain/finance/moves';
import { EMPTY_BANKS, EMPTY_BUCKETS } from '@/domain/finance/defaults';
import { TAWARRU } from '@/domain/finance/buckets';

describe('shareOut', () => {
  it('splits evenly to the cent until figures are given', () => {
    expect(shareOut(100, ['a', 'b', 'c'], {})).toEqual({ shares: { a: 33.34, b: 33.33, c: 33.33 }, left: 0 });
  });
  it('gives the others what a typed figure leaves, and says what nobody takes', () => {
    expect(shareOut(100, ['a', 'b'], { a: 70 }).shares).toEqual({ a: 70, b: 30 });
    expect(shareOut(100, ['a', 'b'], { a: 20, b: 30 }).left).toBe(50);
    expect(shareOut(100, ['a', 'b'], { a: 120 })).toEqual({ shares: { a: 120, b: 0 }, left: -20 });
  });
});

describe('a split move', () => {
  const banks = { ...EMPTY_BANKS, bm: 500 };
  const buckets = { ...EMPTY_BUCKETS, a: 80, b: 10, [TAWARRU]: 100 };
  const out: MoneyMove = { type: 'withdraw', amount: 100, bank: 'bm', bucket: null, shares: { a: 70, b: 30 } };

  it('takes the whole from the bank and each share from its bucket', () => {
    const next = applyMove(banks, buckets, { ...out, shares: { a: 70, b: 10 } });
    expect([next.banks.bm, next.buckets.a, next.buckets.b]).toEqual([400, 10, 0]);
  });
  it('is refused when a bucket is short or the shares are too much', () => {
    expect(moveError(out, banks, buckets)).toBeTruthy();
    expect(moveError({ ...out, type: 'deposit', shares: { a: 90, b: 20 } }, banks, buckets)).toBeTruthy();
    expect(moveError({ ...out, shares: { a: 70 } }, banks, buckets)).toBeNull();
  });
  it("owes only Tawarru's share back", () => {
    expect(urgentDebtFor({ ...out, shares: { a: 60, [TAWARRU]: 40 } }, 'x')?.amount).toBe(40);
  });
});

describe('logParts', () => {
  it('writes a line per part and one for the free rest', () => {
    expect(logParts({ bucket: null, shares: { a: 30, b: 20 } }, 100)).toEqual([{ bucket: 'a', amount: 30 }, { bucket: 'b', amount: 20 }, { bucket: null, amount: 50 }]);
    expect(logParts({ bucket: 'a' }, 100)).toEqual([{ bucket: 'a', amount: 100 }]);
  });
});
