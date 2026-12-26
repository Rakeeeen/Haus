import { describe, expect, it } from 'vitest';
import { inkBox } from '@/ui/inkBox';
import { HEALTH_ICON, TIME_ICON } from '@/ui/sketchIcons.data';

describe('a drawing’s ink', () => {
  it('is boxed from its paths, moving parts included', () => {
    const drawing = { frames: [[[['M100 200C300 50 400 60 500 900Z'], ['M120 210Z']]]], parts: { hand: [[[[], ['M50 500L60 950']]]] } };
    expect(inkBox(drawing as never)).toEqual({ x0: 50, y0: 50, x1: 500, y1: 950 });
  });

  it('lies inside the canvas for the real drawings', () => {
    for (const icon of [HEALTH_ICON, TIME_ICON]) {
      const { x0, y0, x1, y1 } = inkBox(icon);
      expect(x0).toBeGreaterThan(0);
      expect(y0).toBeGreaterThan(0);
      expect(x1).toBeLessThan(1000);
      expect(y1).toBeLessThan(1000);
    }
  });
});
