import { describe, it, expect } from 'vitest';
import { createPool, dropInto, moveRings, ringPlace, restingRings, stepPool, stepRings, STILL, waveSpeed } from '@/domain/waterPool';

describe('the pool', () => {
  it('is round: the corners are outside, the middle inside', () => {
    const pool = createPool(32);
    expect(pool.inside[0]).toBe(0);
    expect(pool.inside[16 * 32 + 16]).toBe(1);
  });

  it('spreads a drop outward and settles back to still', () => {
    const pool = createPool(48);
    dropInto(pool, 0.5, 0.5, 3, 4.5);
    const ring = (r: number) => Math.abs(pool.height[24 * 48 + 24 + r]);
    for (let i = 0; i < 30; i++) stepPool(pool, 0.996);
    expect(ring(10)).toBeGreaterThan(0.05); // the wave has reached ten cells out
    let peak = 1;
    for (let i = 0; i < 6000 && peak >= STILL; i++) peak = stepPool(pool, 0.996);
    expect(peak).toBeLessThan(STILL);
  });

  it('keeps the wall flat', () => {
    const pool = createPool(24);
    dropInto(pool, 0.5, 0.5, 6, 3);
    for (let i = 0; i < 60; i++) stepPool(pool, 0.996);
    expect(pool.height[0]).toBe(0);
    expect(pool.height[23 * 24 + 23]).toBe(0);
  });

  it('crosses a radius in under a second at 180 steps', () => {
    expect(waveSpeed(112, 180)).toBeGreaterThan(1);
  });

  it('stays round: a wave is as tall along the diagonal as along the side', () => {
    const pool = createPool(96);
    dropInto(pool, 0.5, 0.5, 3, 4.5);
    for (let i = 0; i < 50; i++) stepPool(pool, 1);
    const ringAt = (dx: number, dy: number) => Math.max(...Array.from({ length: 40 }, (_, r) => {
      const x = Math.round(48 + (dx * r)), y = Math.round(48 + (dy * r));
      return Math.abs(pool.height[y * 96 + x]);
    }));
    expect(ringAt(Math.SQRT1_2, Math.SQRT1_2) / ringAt(1, 0)).toBeGreaterThan(0.8);
  });
});

describe('the rings', () => {
  it('fill the basin at the goal, the latest innermost', () => {
    expect(ringPlace(0, 5, 12)).toBeLessThan(ringPlace(4, 5, 12));
    expect(ringPlace(11, 12, 12)).toBeCloseTo(0.86);
    expect(ringPlace(15, 16, 12)).toBeCloseTo(0.86); // past the goal they close up
  });

  it('push out one place for a new glass, each when the wave reaches it', () => {
    const before = restingRings(3, 12);
    const after = moveRings(before, 4, 12, 2);
    expect(after).toHaveLength(4);
    expect(after[0]).toMatchObject({ radius: 0, target: ringPlace(0, 4, 12) });
    expect(after[3].target).toBe(ringPlace(3, 4, 12));
    expect(after[3].wait).toBeCloseTo(before[2].radius / 2);
  });

  it('close in when a glass is taken back', () => {
    const after = moveRings(restingRings(4, 12), 3, 12, 2);
    expect(after).toHaveLength(3);
    expect(after.map((r) => r.target)).toEqual([0, 1, 2].map((i) => ringPlace(i, 3, 12)));
  });

  it('overshoot their place, then settle in it', () => {
    const rings = moveRings(restingRings(0, 12), 1, 12, 2);
    let furthest = 0;
    for (let i = 0; i < 600 && stepRings(rings, 1 / 120); i++) furthest = Math.max(furthest, rings[0].radius);
    expect(furthest).toBeGreaterThan(rings[0].target);
    expect(rings[0].radius).toBe(rings[0].target);
  });
});
