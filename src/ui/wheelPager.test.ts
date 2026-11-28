import { describe, expect, it } from 'vitest';
import { createWheelSwipes } from '@/ui/wheelPager';

/** One swipe as a Mac sends it: the fingers building up, then momentum dying away for a long while. */
const FINGERS = [3, 10, 22, 34, 40, 38];
const MOMENTUM = [30, 24, 19, 15, 12, 9, 7, 6, 5, 4, 3, 3, 2, 2, 1, 1, 1];

function run(streams: number[][], gap = 16) {
  const swipes = createWheelSwipes();
  let at = 0, started = 0, released = 0;
  for (const stream of streams) {
    for (const delta of stream) {
      const step = swipes.step(delta, (at += gap));
      if (step.started) started += 1;
      if (step.released) released += 1;
    }
  }
  return { started, released };
}

describe('createWheelSwipes', () => {
  it('releases as soon as the steps die away, and ignores the rest of the momentum', () => {
    expect(run([[...FINGERS, ...MOMENTUM]])).toEqual({ started: 1, released: 1 });
  });

  it('takes swipe after swipe made while the last one is still coasting', () => {
    // No pause between them: each new push starts before the momentum before it has stopped.
    const cut = MOMENTUM.slice(0, 9);
    expect(run([[...FINGERS, ...cut], [...FINGERS, ...cut], [...FINGERS, ...cut], [...FINGERS, ...cut]])).toEqual({ started: 4, released: 4 });
  });

  it('takes a swipe the other way at once', () => {
    expect(run([[...FINGERS, ...MOMENTUM.slice(0, 6)], FINGERS.map((d) => -d).concat(MOMENTUM.slice(0, 6).map((d) => -d))])).toEqual({ started: 2, released: 2 });
  });

  it('keeps a slow, uneven drag as one swipe, released when it stops', () => {
    const swipes = createWheelSwipes();
    const steps = [4, 5, 4, 6, 5, 5, 6, 4].map((d, i) => swipes.step(d, i * 16));
    expect(steps.filter((s) => s.started)).toHaveLength(1);
    expect(steps.some((s) => s.released)).toBe(false);
    expect(swipes.stop()?.velocity).toBeGreaterThan(0);
    expect(swipes.stop()).toBeNull();
  });

  it('starts afresh after a silence', () => {
    const swipes = createWheelSwipes();
    swipes.step(10, 0);
    expect(swipes.step(10, 500).started).toBe(true);
  });
});
