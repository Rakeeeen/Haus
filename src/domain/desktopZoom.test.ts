import { describe, expect, it } from 'vitest';
import { KEY_STEP, wheelZoomFactor, zoomKeyFactor } from './desktopZoom';

describe('zoomKeyFactor', () => {
  it('reads ⌘ with = + − 0', () => {
    expect(zoomKeyFactor('=', true)).toBe(KEY_STEP);
    expect(zoomKeyFactor('+', true)).toBe(KEY_STEP);
    expect(zoomKeyFactor('-', true)).toBe(1 / KEY_STEP);
    expect(zoomKeyFactor('0', true)).toBe(0);
  });
  it('ignores the keys without ⌘, and other keys', () => {
    expect(zoomKeyFactor('=', false)).toBeNull();
    expect(zoomKeyFactor('k', true)).toBeNull();
  });
});

describe('wheelZoomFactor', () => {
  it('enlarges when the wheel goes up and shrinks when it goes down', () => {
    expect(wheelZoomFactor(-50, true)).toBeGreaterThan(1);
    expect(wheelZoomFactor(50, true)).toBeLessThan(1);
    expect(wheelZoomFactor(0, true)).toBe(1);
  });
  it('turning up then down the same amount ends where it started', () => {
    expect(wheelZoomFactor(-30, true) * wheelZoomFactor(30, true)).toBeCloseTo(1);
  });
  it('counts lines as pixels, and caps one big flick', () => {
    expect(wheelZoomFactor(-1, false)).toBeCloseTo(wheelZoomFactor(-40, true));
    expect(wheelZoomFactor(-5000, true)).toBeCloseTo(wheelZoomFactor(-100, true));
  });
});
