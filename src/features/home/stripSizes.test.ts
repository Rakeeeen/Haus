import { describe, expect, it } from 'vitest';
import { grownHeight, maxScroll, scrollForCard, stripSizes, settledHeight } from '@/features/home/stripSizes';

describe('the strips', () => {
  it('grow with the window, within limits', () => {
    expect(stripSizes(820)).toMatchObject({ rest: 62, open: 530 });
    expect(stripSizes(600)).toMatchObject({ rest: 54, open: 440 });
    expect(stripSizes(1400)).toMatchObject({ rest: 68, open: 660 });
  });

  it('gives every card one height on a narrow screen, whatever the window', () => {
    expect(stripSizes(844, false).open).toBe(460);
    expect(stripSizes(1180, false).open).toBe(460);
  });

  it('a grown card goes from where the strips start to the foot of the window', () => {
    expect(grownHeight(820, 189)).toBe(583);
    expect(grownHeight(500, 189)).toBe(440);
  });

  it('keeps the first card at the page’s top, the last at its foot, and one between in the window’s middle', () => {
    const page = { top: 189, rest: 62, open: 530, below: 200, windowHeight: 820 };
    expect(scrollForCard(0, 7, page)).toBe(0);
    expect(scrollForCard(1, 7, page)).toBe(116);
    expect(scrollForCard(6, 7, page)).toBe(189 + 6 * 72 + 530 + 10 + 200 - 820);
    expect(scrollForCard(6, 7, page)).toBe(maxScroll(7, page));
  });

  it('knows how far the page can ever be scrolled: a slide past it would have to come back', () => {
    // A phone: the card's head asked for near the foot is further than the page goes.
    const phone = { top: 189, rest: 64, open: 460, below: 100, windowHeight: 844 };
    expect(maxScroll(7, phone)).toBe(189 + 6 * 74 + 460 + 10 + 100 - 844);
    expect(maxScroll(7, phone)).toBeLessThan(189 + 5 * 74);
  });
});

describe('the height the strips hold under the date', () => {
  // The date stands under this from the first frame of a change: strips still on their way can't push it or pull it.
  it('is every closed strip and the open card, each with its gap', () => {
    expect(settledHeight(7, { rest: 68, open: 660 })).toBe(6 * 78 + 670);
    expect(settledHeight(1, { rest: 68, open: 660 })).toBe(670);
  });
});

describe('on a tall screen', () => {
  // A 32-inch window: the page is barely taller than it, so a middle card's "middle of the window" is past the page's end.
  const page = { top: 130, rest: 68, open: 660, below: 200, windowHeight: 1360 };

  it('never asks the page to scroll further than it goes: the slide would jump back at its end', () => {
    for (let at = 0; at < 8; at += 1) expect(scrollForCard(at, 8, page)).toBeLessThanOrEqual(maxScroll(8, page));
  });
});
