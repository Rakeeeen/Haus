import { describe, expect, it } from 'vitest';
import { cover, isBare, isStill, newScene, refit, stir, thicken, tick, type Scene } from '@/ui/snow/snowScene';
import { FILL_MS, MELT_MS } from '@/ui/snow/snowPile';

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

  it('is pushed only where the pointer goes', () => {
    const scene = newScene(field, 0);
    scene.flakes = [flake(50, 30), flake(90, 30)];
    stir(scene, { x: 50, y: 30, dx: 6, dy: 0 }, () => 0);
    expect(scene.flakes.map((f) => f.col)).toEqual([52, 90]);
  });

  it('takes three hours to reach its limit, and goes no higher', () => {
    const scene = newScene(field, 0);
    cover(scene, 20);
    const away = (now: number) => { for (let i = 0; i < 30; i++) thicken(scene, 600_000, now); };
    away(FILL_MS / 6);
    expect(Math.max(...scene.pile)).toBeLessThanOrEqual(4);
    away(FILL_MS);
    away(FILL_MS * 3);
    expect(Math.max(...scene.pile)).toBeGreaterThanOrEqual(19);
    expect(scene.pile.every((h) => h <= 20)).toBe(true);
    cover(scene, 10);
    expect(scene.pile.every((h) => h <= 10)).toBe(true);
  });

  it('lies nowhere until it knows its limit', () => {
    const scene = newScene(field, 0);
    thicken(scene, 600_000, FILL_MS);
    expect(scene.pile.every((h) => h === 0)).toBe(true);
  });

  it('melts bit by bit while it is not snowing, until nothing is left', () => {
    const scene = newScene(field, 0);
    cover(scene, 10);
    scene.pile.fill(10);
    const lying = () => scene.pile.reduce((sum, h) => sum + h, 0);
    run(scene, 1_000, false);
    expect(lying()).toBeLessThan(1000);
    expect(lying()).toBeGreaterThan(980);
    run(scene, MELT_MS / 2, false);
    expect(lying()).toBeGreaterThan(400);
    expect(lying()).toBeLessThan(600);
    run(scene, MELT_MS, false);
    expect(isBare(scene)).toBe(true);
    expect(scene.pile.every((h) => h === 0)).toBe(true);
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
