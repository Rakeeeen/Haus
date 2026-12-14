import { describe, it, expect } from 'vitest';
import { instapayFee } from '@/domain/finance/fees';

describe('instapayFee', () => {
  it.each([
    [100, 0.5], [500, 0.5], [1000, 1], [1234, 1.23], [5000, 5], [20000, 20], [70000, 20],
  ])('%d EGP costs %d', (amount, fee) => {
    expect(instapayFee(amount)).toBe(fee);
  });

  it('is nothing for no amount', () => {
    expect(instapayFee(0)).toBe(0);
    expect(instapayFee(-5)).toBe(0);
    expect(instapayFee(NaN)).toBe(0);
  });
});
