import { describe, expect, it } from 'vitest';
import { seeded } from '@/ui/rain/rainSeed';
import { BIGGEST_MM, SMALLEST_MM, fallSpeed, followWind, gatheringSpeed, passingDrop } from '@/ui/rain/rainPhysics';

const mean = (rate: number) => {
  const random = seeded(7);
  const sizes = Array.from({ length: 4000 }, () => passingDrop(rate, random));
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(SMALLEST_MM);
  expect(Math.max(...sizes)).toBeLessThanOrEqual(BIGGEST_MM);
  return sizes.reduce((a, b) => a + b, 0) / sizes.length;
};

describe('rain’s physics', () => {
  it('falls at the measured speeds: a 2 mm drop at about 6.5 m/s, a 5 mm one at about 9', () => {
    expect(fallSpeed(2)).toBeCloseTo(6.55, 1);
    expect(fallSpeed(5)).toBeCloseTo(9.14, 1);
  });
  it('has bigger drops in heavier rain', () => {
    expect(mean(20)).toBeGreaterThan(mean(1) + 0.1);
  });
  it('lets a heavy drop lag behind a gust', () => {
    expect(followWind(0, 3, fallSpeed(5), 0.2)).toBeLessThan(followWind(0, 3, fallSpeed(0.6), 0.2));
    expect(followWind(0, 3, fallSpeed(1), 10)).toBeCloseTo(3, 3);
  });
  it('gathers speed from rest and levels off', () => {
    expect(gatheringSpeed(4.5, 0)).toBe(0);
    expect(gatheringSpeed(4.5, 0.1)).toBeCloseTo(0.98, 1);
    expect(gatheringSpeed(4.5, 10)).toBeCloseTo(fallSpeed(4.5), 3);
  });
});
