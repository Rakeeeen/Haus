import { describe, expect, it } from 'vitest';
import { isStill, newScene, refit, stir, tick, type Scene } from '@/ui/snow/snowScene';

const field = { cols: 100, rows: 60 };
const flake = (col: number, row: number) => ({ col, row, big: false, every: 1e9, due: 1e9 });
const run = (scene: Scene, ms: number, snowing: boolean, random?: () => number) => {
  const from = scene.ticked;
  for (let at = from + 50; at <= from + ms; at += 50) tick(scene, at, snowing, random);
};

describe('the snow scene', () => {
  it('starts from the top, and runs out once it stops', () => {
    const scene = newScene(field, 0);
    run(scene, 500, true, () => 0); // chance left out: half a second may otherwise bring no flake at all
    expect(scene.flakes.length).toBeGreaterThan(0);
    expect(scene.flakes.every((f) => f.row < 10)).toBe(true);
    run(scene, 60_000, false);
    expect(isStill(scene)).toBe(true);
  });

  it('lets a flake go once it is off the bottom, leaving nothing lying', () => {
    const scene = newScene(field, 0);
    scene.flakes = [{ col: 5, row: 59, big: false, every: 100, due: 0 }];
    tick(scene, 50, true, () => 0.5);
    expect(scene.flakes).toEqual([]);
  });

  it('is pushed only where the pointer goes', () => {
    const scene = newScene(field, 0);
    scene.flakes = [flake(50, 30), flake(90, 30)];
    stir(scene, { x: 50, y: 30, dx: 6, dy: 0 }, () => 0);
    expect(scene.flakes.map((f) => f.col)).toEqual([52, 90]);
  });

  it('keeps its flakes when the window changes size', () => {
    const scene = newScene(field, 0);
    scene.flakes = [flake(10, 10), flake(90, 10)];
    refit(scene, { cols: 50, rows: 40 });
    expect(scene.flakes.map((f) => f.col)).toEqual([10]);
  });
});
