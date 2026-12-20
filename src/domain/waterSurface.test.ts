import { describe, expect, it } from 'vitest';
import { createSurface, levelForShare, push, stepSurface } from '@/domain/waterSurface';

describe('levelForShare', () => {
  // Two empty rows, then a narrow row over a wide one, then an empty row.
  const rows = [0, 0, 1, 3, 0];

  it('stands at the bottom of the ink when empty and at its top when full', () => {
    expect(levelForShare(rows, 0)).toBeCloseTo(4 / 5);
    expect(levelForShare(rows, 1)).toBeCloseTo(2 / 5);
  });

  it('pours the same amount of water for the same share, so the wide row fills slowly', () => {
    expect(levelForShare(rows, 0.75)).toBeCloseTo(3 / 5);
    expect(levelForShare(rows, 0.375)).toBeCloseTo(3.5 / 5);
  });

  it('stays in range past the goal, and empty when there is no ink', () => {
    expect(levelForShare(rows, 3)).toBeCloseTo(2 / 5);
    expect(levelForShare([0, 0], 0.5)).toBe(1);
  });
});

describe('the surface', () => {
  const run = (surface: ReturnType<typeof createSurface>, target: number) => {
    let frames = 0;
    while (stepSurface(surface, target) && frames < 3000) frames++;
    return frames;
  };

  it('climbs to its level and then holds still', () => {
    const surface = createSurface(40, 1);
    expect(run(surface, 0.4)).toBeLessThan(3000);
    expect(surface.level).toBe(0.4);
  });

  it('carries a push along and lets it die away', () => {
    const surface = createSurface(40, 0.5);
    push(surface, 0, 0.02, 0.1);
    for (let i = 0; i < 40; i++) stepSurface(surface, 0.5);
    expect(Math.abs(surface.height[10])).toBeGreaterThan(0.0005);
    expect(run(surface, 0.5)).toBeLessThan(3000);
    expect(Array.from(surface.height).every((h) => h === 0)).toBe(true);
  });
});
