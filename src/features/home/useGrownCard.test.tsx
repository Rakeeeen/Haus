// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useGrownCard } from '@/features/home/useGrownCard';

vi.mock('@/features/home/followScroll', () => ({ followScroll: () => () => {} }));

const stack = { current: null };
const zen = { zenActive: true, exitZen: () => {} };

/** Every height the card is given, in order, from its first frame. */
const heights = () => {
  const seen: number[] = [];
  const view = renderHook(() => { seen.push(useGrownCard(stack, zen, { open: 500, windowHeight: 900 })); });
  view.unmount();
  return seen;
};

describe('useGrownCard (SPEC 4.9)', () => {
  it('comes back grown from its first frame, not small and then growing', () => {
    const first = heights();
    expect(first[first.length - 1]).toBeGreaterThan(500);
    expect(heights()[0]).toBe(first[first.length - 1]);
  });
});
