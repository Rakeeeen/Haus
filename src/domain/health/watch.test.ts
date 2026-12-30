import { describe, expect, it } from 'vitest';
import { readWatch, type Watch } from '@/domain/health/watch';

describe('the watch’s document', () => {
  it('always has its nights and days, even saved without them', () => {
    expect(readWatch({ readAt: 'x' } as Watch)).toEqual({ readAt: 'x', nights: [], days: {} });
    expect(readWatch(null)).toBeNull();
    expect(readWatch('nonsense' as unknown as Watch)).toBeNull();
  });
});
