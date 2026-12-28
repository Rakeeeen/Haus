import { describe, expect, it } from 'vitest';
import { watchFlick } from '@/features/home/flick';

/** What the watcher says to each step of `travels`, one every `every` ms from `from`. */
const told = (watch: ReturnType<typeof watchFlick>, travels: number[], from = 0, every = 16) =>
  travels.map((travel, i) => watch(travel, from + (i + 1) * every));

const FLICK = [40, 90, 160, 180, 160, 130, 100, 78, 60, 46, 35, 27, 20, 15, 11, 8];

describe('the rest of a flick, or a new push', () => {
  it('holds a whole flick, its rise and its dying down', () => {
    expect(told(watchFlick(0), FLICK)).not.toContain(true);
  });

  it('is not fooled by two steps folded into one', () => {
    const watch = watchFlick(0);
    told(watch, FLICK.slice(0, 8));
    expect(told(watch, [110, 84, 64, 48], 8 * 16, 32)).not.toContain(true);
  });

  it('knows a new push that starts before the last one has died', () => {
    const watch = watchFlick(0);
    told(watch, FLICK.slice(0, 12));
    expect(told(watch, [6, 14, 40, 80, 120], 12 * 16)).toContain(true);
  });

  it('knows a push after a pause, however small, and a turn back', () => {
    const watch = watchFlick(0);
    told(watch, FLICK);
    expect(watch(3, FLICK.length * 16 + 150)).toBe(true);
    expect(watchFlick(0)(-4, 16)).toBe(true);
  });
});
