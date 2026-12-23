import { describe, expect, it } from 'vitest';
import { flakeCount, gustAt, newFlake, nextGust, stepFlake, type Flake } from '@/ui/snow/snowField';

const field = { cols: 100, rows: 50 };
const flake: Flake = { col: 10, row: 10, big: false, every: 300, due: 1000 };

describe('a pixel flake', () => {
  it('jumps one cell when due, not before', () => {
    expect(stepFlake(flake, field, 999, () => 0.5)).toBe(flake);
    expect(stepFlake(flake, field, 1000, () => 0.5)).toMatchObject({ col: 10, row: 11, due: 1300 });
    expect(stepFlake(flake, field, 1000, () => 0.01).col).toBe(9);
  });

  it('keeps falling past the bottom, and a new one starts just above the screen', () => {
    expect(stepFlake({ ...flake, row: 49 }, field, 1000, () => 0.5).row).toBe(50);
    expect(newFlake(field, 0, () => 0.5).row).toBe(-1);
  });

  it('is pushed aside by the wind, a heavy one less', () => {
    expect(stepFlake(flake, field, 1000, () => 0.5, 1).col).toBe(11);
    expect(stepFlake(flake, field, 1000, () => 0.3, -1.5).col).toBe(8);
    expect(stepFlake({ ...flake, big: true }, field, 1000, () => 0.9, 1).col).toBe(10);
    expect(stepFlake({ ...flake, col: 0 }, field, 1000, () => 0.5, -1).col).toBe(99);
  });

  it('is never a blizzard', () => {
    expect(flakeCount({ cols: 1000, rows: 1000 })).toBe(420);
  });
});

describe('a gust', () => {
  it('comes after a while, swells and dies down', () => {
    const gust = nextGust(0, () => 0.75);
    expect(gust.from).toBeGreaterThan(4000);
    expect(gustAt(gust, gust.from - 1)).toBe(0);
    expect(gustAt(gust, gust.from + gust.length / 2)).toBeCloseTo(gust.strength);
    expect(gustAt(gust, gust.from + gust.length + 1)).toBe(0);
  });
});
