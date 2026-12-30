/** The candle's drawing, worked out from how much wax stands. Units are those of its `VIEW` canvas. */
/** Headroom above a whole candle, so its flame's glow is not cut off by what holds it. */
export const VIEW = { width: 200, height: 300 };
export const BASE = 270;
const LEFT = 62;
const RIGHT = 138;
/** A stub is left when the wax is gone, so there is still a candle to gather back. */
const STUB = 26;
const WHOLE = 180;

export const topOf = (wax: number): number => BASE - STUB - (WHOLE - STUB) * wax;

/** The column of wax under its melted, uneven rim. */
export const bodyPath = (top: number): string =>
  `M ${LEFT} ${top + 7} C ${LEFT + 3} ${top - 5} ${LEFT + 20} ${top - 3} ${LEFT + 31} ${top + 1}`
  + ` C ${LEFT + 44} ${top + 5} ${LEFT + 55} ${top - 7} ${LEFT + 66} ${top - 1}`
  + ` C ${RIGHT - 4} ${top + 2} ${RIGHT} ${top + 4} ${RIGHT} ${top + 10}`
  + ` L ${RIGHT} ${BASE - 6} C ${RIGHT} ${BASE + 6} ${LEFT} ${BASE + 6} ${LEFT} ${BASE - 6} Z`;

/** Each runs down from the rim once that much has burned, as long as `reach`. */
const DRIPS = [
  { x: 68, from: 0.04, reach: 52, width: 10 },
  { x: 129, from: 0.18, reach: 84, width: 12 },
  { x: 86, from: 0.34, reach: 34, width: 8 },
  { x: 116, from: 0.52, reach: 60, width: 9 },
  { x: 75, from: 0.68, reach: 44, width: 8 },
];
const GROWN_OVER = 0.3;

export interface Drip { d: string; x: number; end: number; half: number }

export function drips(wax: number): Drip[] {
  const top = topOf(wax);
  const burned = 1 - wax;
  return DRIPS.flatMap(({ x, from, reach, width }) => {
    const length = Math.min(Math.min(1, Math.max(0, (burned - from) / GROWN_OVER)) * reach, BASE - top - 8);
    if (length < 4) return [];
    const half = width / 2;
    const end = top + 6 + length;
    // It leaves the rim with a shoulder either side, thins, and ends in a heavy bead.
    const d = `M ${x - half - 2} ${top + 3} C ${x - half} ${top + 4} ${x - half * 0.55} ${top + 8} ${x - half * 0.6} ${top + length * 0.55}`
      + ` C ${x - half * 0.65} ${end - width} ${x - half} ${end - width * 0.8} ${x - half} ${end - half}`
      + ` C ${x - half} ${end + half * 0.9} ${x + half} ${end + half * 0.9} ${x + half} ${end - half}`
      + ` C ${x + half} ${end - width * 0.8} ${x + half * 0.65} ${end - width} ${x + half * 0.6} ${top + length * 0.55}`
      + ` C ${x + half * 0.55} ${top + 8} ${x + half} ${top + 4} ${x + half + 2} ${top + 3} Z`;
    return [{ d, x, end, half }];
  });
}

/** The wax that has run off, spreading round the foot as it burns. */
export const puddle = (wax: number): { rx: number; ry: number } => ({ rx: 40 + 34 * (1 - wax), ry: 6 + 6 * (1 - wax) });
