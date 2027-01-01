import { describe, expect, it } from 'vitest';
import { isDry, newScene, setLedges, stepScene, type Ledge, type Scene } from '@/ui/rain/rainScene';
import { seeded } from '@/ui/rain/rainSeed';
import { spellsOf, type DayParts } from '@/ui/rain/rainWeather';

const parts: DayParts = { fajr: 300, sunrise: 390, dhuhr: 720, asr: 900, isha: 1140 };
/** Well into a downpour of that day: rain enough to see everything it does. */
const pour = spellsOf(20270101, parts).find((spell) => spell.kind === 'downpour')!;
const START = new Date(2027, 0, 1).getTime() + (pour.from + 3) * 60_000;
let frames = 0;
/** The next sixtieth of a second, on a clock that only the test moves. */
const moment = () => ({ seconds: 1 / 60, now: new Date(START + (frames++ * 1000) / 60) });
const card: Ledge = { id: 'time', left: 100, right: 700, top: 200, bottom: 400 };
const run = (scene: Scene, seconds: number, raining: boolean, random: () => number) => {
  for (let t = 0; t < seconds; t += 1 / 60) stepScene(scene, moment(), raining, random);
};
const rainy = () => {
  const random = seeded(11);
  const scene = newScene(800, 600);
  scene.day = parts;
  setLedges(scene, [card]);
  return { scene, random };
};

describe('the rain scene', () => {
  it('comes in little by little', () => {
    const { scene, random } = rainy();
    run(scene, 0.5, true, random);
    const early = scene.drops.length;
    run(scene, 6, true, random);
    expect(scene.drops.length).toBeGreaterThan(early * 2);
  });
  it('lands on a card, splashes, and later drips from its foot', () => {
    const { scene, random } = rainy();
    let splashed = false;
    let dripped = false;
    for (let t = 0; t < 900; t++) {
      stepScene(scene, moment(), true, random);
      splashed ||= scene.spray.some((bead) => bead.floor === card.top);
      dripped ||= scene.drips.some((drip) => drip.full >= 1 && drip.y > card.bottom);
    }
    expect(splashed).toBe(true);
    expect(dripped).toBe(true);
  });
  it('runs out when it stops', () => {
    const { scene, random } = rainy();
    run(scene, 8, true, random);
    run(scene, 6, false, random);
    expect(isDry(scene)).toBe(true);
  });
  it('drops nothing from a foot that is no longer there', () => {
    const { scene, random } = rainy();
    run(scene, 8, true, random);
    setLedges(scene, []);
    expect(scene.drips.every((drip) => drip.full >= 1)).toBe(true);
  });
  it('splashes off the mouse', () => {
    const { scene, random } = rainy();
    setLedges(scene, []);
    scene.pointer = { x: 400, y: 300 };
    let splashed = false;
    for (let t = 0; t < 600; t++) {
      stepScene(scene, moment(), true, random);
      splashed ||= scene.spray.some((bead) => bead.floor < 300 && bead.floor > 280);
    }
    expect(splashed).toBe(true);
  });
});
