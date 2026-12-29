import { describe, expect, it } from 'vitest';
import { FOLD, pageWait, stripWait, SWAP } from '@/features/home/stripMotion';

describe('coming back from a grown card', () => {
  // The open card is carried down by the strips unfolding above it and up by the page's slide. Only when they set off
  // together does it go straight to its place; on waits of their own it ran past it and sank back.
  it('every strip above the open card sets off with the page', () => {
    for (let openAt = 1; openAt < 7; openAt++) {
      for (let index = 0; index < openAt; index++) expect(stripWait(index, openAt)).toBe(pageWait(openAt));
    }
  });
  it('those below still come one after another, and the open one at once', () => {
    expect(stripWait(3, 3)).toBe(0);
    expect(stripWait(5, 3)).toBeGreaterThan(stripWait(4, 3));
  });
});

/** The share of the way covered at `time` (a share of the duration) on a CSS-style curve. */
function covered([x1, y1, x2, y2]: number[], time: number): number {
  const along = (s: number, a: number, b: number) => 3 * (1 - s) ** 2 * s * a + 3 * (1 - s) * s * s * b + s ** 3;
  let low = 0, high = 1;
  for (let i = 0; i < 40; i++) { const mid = (low + high) / 2; if (along(mid, x1, x2) < time) low = mid; else high = mid; }
  return along(low, y1, y2);
}

describe('a card arriving', () => {
  // A long tail left the last pixel of a grown card moving a fifth of a second after it looked there, as if it hung.
  it.each([['growing and giving back', FOLD], ['changing cards', SWAP]])('%s: the last two pixels take under a tenth of a second', (_, glide) => {
    let time = 0;
    while (time < 1 && (1 - covered(glide.ease, time)) * 131 > 2) time += 0.001;
    expect((1 - time) * glide.duration).toBeLessThan(0.1);
  });
});
