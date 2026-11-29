import { describe, expect, it } from 'vitest';
import { historySwipe, HISTORY_SWIPE_PX } from '@/ui/historySwipeDecision';

describe('historySwipe', () => {
  it('goes back or forward once the swipe is long enough', () => {
    expect(historySwipe(-HISTORY_SWIPE_PX)).toBe('back');
    expect(historySwipe(HISTORY_SWIPE_PX + 50)).toBe('forward');
    expect(historySwipe(-HISTORY_SWIPE_PX + 1)).toBeNull();
    expect(historySwipe(0)).toBeNull();
  });
});
