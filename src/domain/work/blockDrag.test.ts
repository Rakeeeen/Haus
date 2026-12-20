import { describe, expect, it } from 'vitest';
import { boxBetween, edgeScroll, gapAt, reorder, touching } from '@/domain/work/blockDrag';

const blocks = [0, 1, 2].map((i) => ({ left: 100, right: 500, top: i * 50, bottom: i * 50 + 40 }));

describe('blockDrag', () => {
  it('picks every block the rectangle touches, dragged any way', () => {
    expect(touching(boxBetween({ x: 600, y: 60 }, { x: 450, y: 10 }), blocks)).toEqual([0, 1]);
    expect(touching(boxBetween({ x: 520, y: 0 }, { x: 580, y: 140 }), blocks)).toEqual([]);
  });

  it('finds the gap a drop lands in', () => {
    expect([gapAt(5, blocks), gapAt(30, blocks), gapAt(95, blocks), gapAt(999, blocks)]).toEqual([0, 1, 2, 3]);
  });

  it('moves the picked ones together, up or down, keeping their order', () => {
    const items = ['a', 'b', 'c', 'd', 'e'];
    expect(reorder(items, new Set([1, 3]), 0)).toEqual(['b', 'd', 'a', 'c', 'e']);
    expect(reorder(items, new Set([0, 1]), 5)).toEqual(['c', 'd', 'e', 'a', 'b']);
    expect(reorder(items, new Set([2]), 3)).toEqual(items); // dropped where it was
  });

  it('scrolls only near the edges, faster the nearer', () => {
    expect(edgeScroll(400, 800)).toBe(0);
    expect(edgeScroll(0, 800)).toBeLessThan(edgeScroll(60, 800));
    expect(edgeScroll(800, 800)).toBeGreaterThan(edgeScroll(730, 800));
  });
});
