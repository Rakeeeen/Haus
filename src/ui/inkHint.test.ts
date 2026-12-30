import { describe, expect, it } from 'vitest';
import { inkHint } from '@/ui/inkHint';

describe('inkHint', () => {
  it('thickens a small drawing to 1.7 px on a screen without Retina, and leaves a large one as drawn', () => {
    expect((50 + inkHint(24, 50)) * 24 / 1000).toBeCloseTo(1.7, 1);
    expect((84 + inkHint(16, 84)) * 16 / 1000).toBeCloseTo(1.7, 1);
    expect(inkHint(72, 50)).toBe(0);
    expect(inkHint('100%', 50)).toBe(0);
  });
});
