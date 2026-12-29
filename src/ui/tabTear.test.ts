import { describe, expect, it } from 'vitest';
import { tornOff } from '@/ui/tabTear';

const strip = { top: 12, bottom: 44 };

describe('a dragged tab', () => {
  it('stays while the pointer is on or near its strip', () => {
    expect(tornOff(300, 28, strip, 1280)).toBe(false);
    expect(tornOff(300, 80, strip, 1280)).toBe(false);
  });
  it('is torn off well below it, or out of the window', () => {
    expect(tornOff(300, 140, strip, 1280)).toBe(true);
    expect(tornOff(300, -60, strip, 1280)).toBe(true);
    expect(tornOff(1400, 28, strip, 1280)).toBe(true);
  });
});
