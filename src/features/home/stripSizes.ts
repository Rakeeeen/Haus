/**
 * How big Home's strips are in a window of a given height: a taller window gives taller strips and, on a wide screen, a
 * taller open card. On a narrow one every card has the same height whatever it holds, so changing cards changes no size.
 */
export const STRIP_GAP = 10;
/** The page's own room under its last line (PageFrame): a grown card stops this far from the window's foot. */
export const FOOT = 48;

/** Tall enough for the fullest card there: the time, with every clock under it. */
const NARROW_OPEN = 460;

const within = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value));

export function stripSizes(windowHeight: number, wide = true) {
  const rest = within(Math.round(windowHeight * 0.076), 54, 68);
  return { rest, hover: rest + 6, press: rest + 10, open: wide ? within(windowHeight - 290, 440, 660) : NARROW_OPEN };
}

/** A grown card's height: from where the strips start, under the header, down to the window's foot. It grows downwards only. */
export const grownHeight = (windowHeight: number, top: number): number => Math.max(440, windowHeight - top - FOOT);

/** How much the open card's contents are drawn down to suit its height. */
export const bodyScale = (height: number): number => within(height / 640, 0.8, 0.94);

/** What a scroll is worked out from: where the strips start, a closed strip, the open card, what is under them, the window. */
interface Page { top: number; rest: number; open: number; below: number; windowHeight: number }

/** What `count` strips take once they have settled, one of them open, each with the gap under it. */
export const settledHeight = (count: number, { rest, open }: { rest: number; open: number }): number =>
  (count - 1) * (rest + STRIP_GAP) + open + STRIP_GAP;

/** How far the page goes once the strips have settled. */
export const maxScroll = (count: number, { top, below, windowHeight, ...sizes }: Page): number =>
  Math.max(0, Math.round(top + settledHeight(count, sizes) + below - windowHeight));

/**
 * Where to scroll for the open card, the one `at` of `count`: the first stands at the page's top and the last at its foot;
 * one between comes to the window's middle, level with the list at the side. `top` is where the strips start and `below`
 * what the page holds under them.
 */
export function scrollForCard(at: number, count: number, page: Page): number {
  const { top, rest, open, windowHeight } = page;
  if (at <= 0) return 0;
  const card = top + at * (rest + STRIP_GAP);
  const end = maxScroll(count, page);
  if (at >= count - 1) return end;
  // Never past the page's end: a tall window has less to scroll than a card's middle asks for, and the slide there
  // (followScroll) would be taken back in one jump when the real scroll stopped short.
  return Math.max(0, Math.min(end, Math.round(card + open / 2 - windowHeight / 2)));
}
