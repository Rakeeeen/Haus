import { birthRate, gustAt, newFlake, nextGust, stepFlake, wrapCol, type Field, type Flake, type Gust, type Random } from '@/ui/snow/snowField';

export interface Scene { field: Field; flakes: Flake[]; gust: Gust; ticked: number }

/** How far around the pointer the air moves, in cells. */
const REACH = 8;

export const newScene = (field: Field, now: number, random: Random = Math.random): Scene =>
  ({ field, flakes: [], gust: nextGust(now, random), ticked: now });

/** The window changed size: the same snow on the new field, less what now falls outside it. */
export function refit(scene: Scene, field: Field): void {
  scene.flakes = scene.flakes.filter((flake) => flake.col < field.cols && flake.row < field.rows);
  scene.field = field;
}

/** Nothing is in the air any more. */
export const isStill = (scene: Scene): boolean => !scene.flakes.length;

/** The scene a moment later. While it isn't `snowing` nothing new falls, and what is in the air comes down. */
export function tick(scene: Scene, now: number, snowing: boolean, random: Random = Math.random): void {
  const { field } = scene;
  const elapsed = Math.min(200, now - scene.ticked);
  scene.ticked = now;
  if (now > scene.gust.from + scene.gust.length) scene.gust = nextGust(now, random);
  const wind = gustAt(scene.gust, now);
  scene.flakes = scene.flakes.flatMap((flake) => {
    // With the snow turned off what is left hurries down.
    const moved = stepFlake(snowing ? flake : { ...flake, due: flake.due - elapsed / 2 }, field, now, random, wind);
    return moved.row < field.rows ? [moved] : [];
  });
  if (!snowing) return;
  const births = birthRate(field) * elapsed;
  for (let i = 0; i < Math.floor(births) + (random() < births % 1 ? 1 : 0); i++) scene.flakes.push(newFlake(field, now, random));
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
}
