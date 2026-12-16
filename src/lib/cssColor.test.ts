import { describe, it, expect } from 'vitest';
import { parseColor } from '@/lib/cssColor';

describe('parseColor', () => {
  it('reads every form a computed style gives back', () => {
    expect(parseColor(' #D6D6D6')).toEqual([214, 214, 214]);
    expect(parseColor('#fff')).toEqual([255, 255, 255]);
    expect(parseColor('rgb(20, 20, 19)')).toEqual([20, 20, 19]);
    expect(parseColor('rgba(10, 20, 30, 0.5)')).toEqual([10, 20, 30]);
    expect(parseColor('color(srgb 1 0.5 0)')).toEqual([255, 128, 0]);
  });
  it('is null for anything else', () => {
    expect(parseColor('')).toBeNull();
    expect(parseColor('var(--ink)')).toBeNull();
  });
});
