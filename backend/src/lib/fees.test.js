// The bot ports the fee by hand from src/domain/ (no shared build): this keeps the two answering alike.
import { describe, it, expect } from 'vitest';
import { instapayFee } from './fees.js';
import { instapayFee as webFee } from '../../../src/domain/finance/fees';

describe('InstaPay fee: bot ↔ web', () => {
  it('agrees', () => {
    for (const amount of [0, 1, 499, 500, 501, 1234.56, 19999, 25000]) expect(instapayFee(amount)).toBe(webFee(amount));
  });
});
