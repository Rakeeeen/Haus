import { birthRate, gustAt, newFlake, nextGust, stepFlake, wrapCol, type Field, type Flake, type Gust, type Random } from '@/ui/snow/snowField';
import { depthAt, emptyPile, FILL_MS, heap, melt, MELT_MS, settle, sweep, type Highest, type Pile } from '@/ui/snow/snowPile';

/** A bit of snow knocked into the air, in cells and cells a second. */
interface Bit { x: number; y: number; vx: number; vy: number; life: number }

export interface Scene {
  field: Field; flakes: Flake[]; pile: Pile; bits: Bit[]; gust: Gust; ticked: number;
  /** When it began, and how many cells high it may get in the end (0: not known yet). */
  since: number; limit: number;
}

/** How far around the pointer the air moves, in cells. */
const REACH = 8;
/** The most bits one stroke throws up, however deep it cuts. */
const THROWN = 60;
const GRAVITY = 70;

export const newScene = (field: Field, now: number, random: Random = Math.random): Scene =>
  ({ field, flakes: [], pile: emptyPile(field), bits: [], gust: nextGust(now, random), ticked: now, since: now, limit: 0 });

const highestAt = ({ field, limit, since }: Scene, now: number): Highest => (col) => Math.min(field.rows, depthAt(col, limit, now - since));

/** The snow may stand `limit` cells high and no higher: what already stands higher is cut down. */
export function cover(scene: Scene, limit: number): void {
  if (limit === scene.limit) return;
  scene.limit = limit;
  const highest = highestAt(scene, scene.since + FILL_MS);
  scene.pile = scene.pile.map((high, col) => Math.min(high, highest(col)));
}

/** The window changed size: the same snow on the new field. The pile is stretched to the new width, nothing starts over. */
export function refit(scene: Scene, field: Field): void {
  const { pile } = scene;
  scene.pile = emptyPile(field).map((_, col) => Math.min(pile[Math.floor((col * pile.length) / field.cols)] ?? 0, field.rows));
  scene.flakes = scene.flakes.filter((flake) => flake.col < field.cols && flake.row < field.rows);
  scene.field = field;
}

/** Nothing is moving any more. */
export const isStill = (scene: Scene): boolean => !scene.flakes.length && !scene.bits.length;

/** Nothing is left lying either. */
export const isBare = (scene: Scene): boolean => scene.pile.every((high) => high <= 0);

/** `ms` without snow: the pile melts, cell by cell, as fast as takes the deepest one MELT_MS. */
export function thaw({ pile, limit }: Scene, ms: number, random: Random = Math.random): void {
  const due = (pile.length * Math.max(1, limit) * ms) / MELT_MS;
  melt(pile, Math.floor(due) + (random() < due % 1 ? 1 : 0), random);
}

function fly(bits: Bit[], dt: number) {
  for (const bit of bits) { bit.vy += GRAVITY * dt; bit.x += bit.vx * dt; bit.y += bit.vy * dt; bit.life -= dt; }
  return bits.filter((bit) => bit.life > 0);
}

/** The scene a moment later. While it isn't `snowing` nothing new falls, what is in the air comes down, and the pile melts. */
export function tick(scene: Scene, now: number, snowing: boolean, random: Random = Math.random): void {
  const { field, pile } = scene;
  const elapsed = Math.min(200, now - scene.ticked);
  scene.ticked = now;
  if (now > scene.gust.from + scene.gust.length) scene.gust = nextGust(now, random);
  const wind = gustAt(scene.gust, now);
  const highest = highestAt(scene, now);
  scene.flakes = scene.flakes.flatMap((flake) => {
    // With the snow turned off what is left hurries down.
    const moved = stepFlake(snowing ? flake : { ...flake, due: flake.due - elapsed / 2 }, field, now, random, wind);
    if (moved.row < field.rows - pile[moved.col] - 1) return [moved];
    if (snowing) settle(pile, moved.col, random, highest);
    return [];
  });
  if (snowing) {
    const births = birthRate(field) * elapsed;
    for (let i = 0; i < Math.floor(births) + (random() < births % 1 ? 1 : 0); i++) scene.flakes.push(newFlake(field, now, random));
  }
  if (!snowing) thaw(scene, elapsed, random);
  scene.bits = fly(scene.bits, elapsed / 1000);
}

/** The pointer moved by (`dx`, `dy`) to (`x`, `y`), all in cells: only the snow around it feels it. */
export function stir(scene: Scene, { x, y, dx, dy }: { x: number; y: number; dx: number; dy: number }, random: Random = Math.random): void {
  const speed = Math.hypot(dx, dy);
  if (speed < 0.2) return;
  const push = Math.min(1, speed / 3);
  for (const flake of scene.flakes) {
    const near = 1 - Math.hypot(flake.col - x, flake.row - y) / REACH;
    if (near <= 0) continue;
    if (random() < near * push) flake.col = wrapCol(flake.col + Math.sign(dx) * (random() < near ? 2 : 1), scene.field.cols);
    if (random() < near * push * 0.5) flake.row += Math.sign(dy);
  }
  // Along the whole way it came, not only where it is now: a quick stroke leaves no teeth behind.
  const steps = Math.ceil(speed / (REACH / 2));
  const cut = Array.from({ length: steps }, (_, i) => (i + 1) / steps - 1)
    .flatMap((back) => sweep(scene.pile, scene.field.rows, Math.round(x + dx * back), Math.round(y + dy * back), REACH / 2));
  for (const cell of cut.filter((_, i) => i % Math.ceil(cut.length / THROWN) === 0)) {
    scene.bits.push({ x: cell.col, y: cell.row, vx: dx * 6 + (random() - 0.5) * 18, vy: -8 - random() * 22, life: 0.5 + random() * 0.7 });
  }
}

/** Time went by with nobody looking: the snow lies thicker. */
export function thicken(scene: Scene, awayMs: number, now: number, random: Random = Math.random): void {
  heap(scene.pile, Math.round(Math.min(awayMs / 1000, 300) * (scene.field.cols / 40)), random, highestAt(scene, now));
}
