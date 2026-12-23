import { describe, expect, it } from 'vitest';
import { isStill, newScene, refit, stir, thicken, tick, type Scene } from '@/ui/snow/snowScene';

const field = { cols: 100, rows: 60 };
const flake = (col: number, row: number) => ({ col, row, big: false, every: 1e9, due: 1e9 });
const run = (scene: Scene, ms: number, snowing: boolean) => {
  const from = scene.ticked;
  for (let at = from + 50; at <= from + ms; at += 50) tick(scene, at, snowing);
};

describe('the snow scene', () => {
  it('starts from the top, and runs out once it stops', () => {
    const scene = newScene(field, 0);
    run(scene, 500, true);
    expect(scene.flakes.length).toBeGreaterThan(0);
    expect(scene.flakes.every((f) => f.row < 10)).toBe(true);
    run(scene, 60_000, false);
    expect(isStill(scene)).toBe(true);
  });

  it('is pushed only where the pointer goes', () => {
    const scene = newScene(field, 0);
    scene.flakes = [flake(50, 30), flake(90, 30)];
    stir(scene, { x: 50, y: 30, dx: 6, dy: 0 }, () => 0);
    expect(scene.flakes.map((f) => f.col)).toEqual([52, 90]);
  });

  it('lies thicker each time you were away, up to the whole screen and no further', () => {
    const scene = newScene(field, 0);
    thicken(scene, 600_000);
    const once = scene.pile.reduce((sum, h) => sum + h, 0);
    thicken(scene, 600_000);
    expect(scene.pile.reduce((sum, h) => sum + h, 0)).toBe(once * 2);
    for (let i = 0; i < 20; i++) thicken(scene, 600_000);
    expect(scene.pile.every((h) => h === field.rows)).toBe(true);
  });

  it('keeps its snow when the window changes size', () => {
    const scene = newScene(field, 0);
    scene.pile.fill(3);
    scene.flakes = [flake(10, 10), flake(90, 10)];
    refit(scene, { cols: 50, rows: 40 });
    expect(scene.pile).toHaveLength(50);
    expect(scene.pile.every((h) => h === 3)).toBe(true);
    expect(scene.flakes.map((f) => f.col)).toEqual([10]);
  });

  it('leaves no teeth behind a quick stroke', () => {
    const scene = newScene(field, 0);
    scene.pile.fill(20);
    stir(scene, { x: 80, y: 50, dx: 60, dy: 0 });
    expect(scene.pile.slice(20, 81).every((h) => h <= 10)).toBe(true);
    expect(scene.pile[5]).toBe(20);
  });

  it('scatters the pile where it is brushed', () => {
    const scene = newScene(field, 0);
    scene.pile.fill(6);
    stir(scene, { x: 50, y: 56, dx: 3, dy: 0 });
    expect(scene.pile[50]).toBeLessThan(6);
    expect(scene.pile[10]).toBe(6);
    expect(scene.bits.length).toBeGreaterThan(0);
  });
});
