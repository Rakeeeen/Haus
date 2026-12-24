import { describe, expect, it } from 'vitest';
import { EDGE_PULL_PX, historySwipe, HISTORY_SWIPE_PX, isBackPull, lockAxis } from '@/ui/historySwipeDecision';

describe('historySwipe', () => {
  it('goes back or forward once the swipe is long enough', () => {
    expect(historySwipe(-HISTORY_SWIPE_PX)).toBe('back');
    expect(historySwipe(HISTORY_SWIPE_PX + 50)).toBe('forward');
    expect(historySwipe(-HISTORY_SWIPE_PX + 1)).toBeNull();
    expect(historySwipe(0)).toBeNull();
  });
});

describe('lockAxis', () => {
  it('waits until the gesture has moved', () => {
    expect(lockAxis(2, 1)).toBeNull();
  });
  it('locks sideways only when clearly sideways', () => {
    expect(lockAxis(-12, 3)).toBe('x');
    expect(lockAxis(10, 8)).toBe('y');
    expect(lockAxis(1, -20)).toBe('y');
  });
});

describe('isBackPull', () => {
  it('takes a long enough pull inward from the right edge, not a scroll', () => {
    expect(isBackPull(-EDGE_PULL_PX, 10)).toBe(true);
    expect(isBackPull(-EDGE_PULL_PX + 1, 0)).toBe(false);
    expect(isBackPull(EDGE_PULL_PX, 0)).toBe(false);
    expect(isBackPull(-80, 120)).toBe(false);
  });
});
