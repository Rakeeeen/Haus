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

/**
 * Where to scroll for the open card, the one `at` of `count`: the first stands at the page's top and the last at its foot;
 * one between comes to the window's middle, level with the list at the side. `top` is where the strips start and `below`
 * what the page holds under them.
 */
export function scrollForCard(at: number, count: number, { top, rest, open, below, windowHeight }: { top: number; rest: number; open: number; below: number; windowHeight: number }): number {
  if (at <= 0) return 0;
  const card = top + at * (rest + STRIP_GAP);
  const to = at < count - 1 ? card + open / 2 - windowHeight / 2 : card + open + STRIP_GAP + below - windowHeight;
  return Math.max(0, Math.round(to));
}
