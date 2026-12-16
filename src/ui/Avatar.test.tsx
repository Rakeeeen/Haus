import { describe, expect, it } from 'vitest';
import { initialSize } from '@/ui/Avatar';

describe('initialSize', () => {
  it('draws a Latin letter at half the round', () => {
    expect(initialSize('H', 22)).toBe(11);
  });

  it('draws an Arabic letter larger, so it stands as tall as a Latin capital', () => {
    expect(initialSize('ح', 22)).toBe(14);
    expect(initialSize('ح', 20)).toBe(14);
    expect(initialSize('ح', 32)).toBeGreaterThan(initialSize('H', 32));
  });
});
