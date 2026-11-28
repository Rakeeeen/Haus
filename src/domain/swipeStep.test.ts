import { describe, expect, it } from 'vitest';
import { swipeTarget } from '@/domain/swipeStep';

const IDS = ['water', 'tasks', 'time'];

describe('swipeTarget', () => {
  it('takes the next card on a drag to the left and the one before on a drag to the right', () => {
    expect(swipeTarget(IDS, 'tasks', -80, 5)).toBe('time');
    expect(swipeTarget(IDS, 'tasks', 80, 5)).toBe('water');
  });
  it('stops at the ends', () => {
    expect(swipeTarget(IDS, 'water', 80, 0)).toBeNull();
    expect(swipeTarget(IDS, 'time', -80, 0)).toBeNull();
  });
  it('ignores a short drag, a mostly vertical one and an unknown card', () => {
    expect(swipeTarget(IDS, 'tasks', -20, 0)).toBeNull();
    expect(swipeTarget(IDS, 'tasks', -60, 90)).toBeNull();
    expect(swipeTarget(IDS, 'gone', -80, 0)).toBeNull();
  });
});
