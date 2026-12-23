/**
 * Pixel snow, as data: every flake sits on a coarse grid and jumps a whole cell at a time, straight down in still air, each
 * at its own pace. A gust makes them all jump aside for a while. Everything is in cells; the drawing decides how big a cell is.
 */
export interface Flake {
  col: number;
  row: number;
  big: boolean;
  /** How long between its jumps, and when the next one is due (ms). */
  every: number;
  due: number;
}

export interface Field { cols: number; rows: number }

/** A breath of wind: when it starts, how long it lasts, and how hard it blows at its height (cells aside per jump). */
export interface Gust { from: number; length: number; strength: number }

export type Random = () => number;

/** The time between a flake's jumps lies between these (ms). */
const FASTEST = 130;
const SLOWEST = 320;

/** `col` brought back onto the field: what leaves one side comes in at the other. */
export const wrapCol = (col: number, cols: number): number => ((col % cols) + cols) % cols;

/** A new flake just above the screen. */
export function newFlake({ cols }: Field, now: number, random: Random): Flake {
  const every = FASTEST + random() * (SLOWEST - FASTEST);
  return { col: Math.floor(random() * cols), row: -1, big: random() < 0.2, every, due: now + random() * every };
}

/** Whole cells to go aside for a wind of `wind`: its fraction is taken by chance. A big flake is heavier and gives less. */
function aside(wind: number, big: boolean, random: Random): number {
  const force = Math.abs(wind) * (big ? 0.7 : 1);
  if (!force) return 0;
  return Math.sign(wind) * (Math.floor(force) + (random() < force % 1 ? 1 : 0));
}

/** The flake a moment later: the same one if its jump isn't due. */
export function stepFlake(flake: Flake, field: Field, now: number, random: Random, wind = 0): Flake {
  if (now < flake.due) return flake;
  const drift = random();
  const wobble = drift < 0.05 ? -1 : drift > 0.95 ? 1 : 0;
  const col = wrapCol(flake.col + wobble + aside(wind, flake.big, random), field.cols);
  return { ...flake, col, row: flake.row + 1, due: now + flake.every };
}

/** How many flakes are in the air over a screen of this size when it has been snowing a while. */
export const flakeCount = ({ cols, rows }: Field): number => Math.min(420, Math.round((cols * rows) / 58));

/** How many new flakes keep that many in the air, per millisecond: each one lives as long as its fall. */
export const birthRate = (field: Field): number => flakeCount(field) / (field.rows * ((FASTEST + SLOWEST) / 2));

/** The next breath of wind, some seconds after `now`, either way. */
export function nextGust(now: number, random: Random): Gust {
  return { from: now + 4000 + random() * 10000, length: 2500 + random() * 3000, strength: (random() < 0.5 ? -1 : 1) * (0.6 + random() * 0.9) };
}

/** How hard a gust blows at `now`: it swells, then dies down. */
export function gustAt({ from, length, strength }: Gust, now: number): number {
  const through = (now - from) / length;
  return through > 0 && through < 1 ? strength * Math.sin(through * Math.PI) : 0;
}
