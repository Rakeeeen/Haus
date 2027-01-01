import { describe, expect, it } from 'vitest';
import { seeded } from '@/ui/rain/rainSeed';
import { advanceWind, stillWind, windAt, type Gust } from '@/ui/rain/rainWind';

/** Hours of wind, half a second at a time: every gust that came, with the calm before it. */
function watch(hours: number) {
  const random = seeded(5);
  const wind = stillWind();
  const came: { gust: Gust; after: number }[] = [];
  let calm = 0;
  for (let t = 0; t < hours * 3600; t += 0.5) {
    const had = wind.gust;
    advanceWind(wind, 0.5, { width: 1400, every: 60 }, random);
    if (!wind.gust) calm += 0.5;
    else if (!had) { came.push({ gust: wind.gust, after: calm }); calm = 0; }
  }
  return came;
}
const came = watch(30);

describe('the wind', () => {
  it('keeps no beat: the waits run from next to nothing to minutes', () => {
    const waits = came.map((c) => c.after);
    expect(waits.filter((w) => w < 10).length).toBeGreaterThan(waits.length / 12);
    expect(waits.filter((w) => w > 120).length).toBeGreaterThan(waits.length / 12);
  });
  it('comes from either side, in any strength and length', () => {
    expect(new Set(came.map((c) => c.gust.way)).size).toBe(2);
    expect(Math.min(...came.map((c) => c.gust.strength))).toBeLessThan(1);
    expect(Math.max(...came.map((c) => c.gust.strength))).toBeGreaterThan(3.5);
    expect(Math.max(...came.map((c) => c.gust.length))).toBeGreaterThan(17);
  });
  it('does not turn round between gusts that come close together', () => {
    came.slice(1).forEach(({ gust, after }, i) => { if (after < 19.5) expect(gust.way).toBe(came[i].gust.way); });
  });
  it('is nearly still between gusts', () => {
    expect(Math.abs(windAt(stillWind(), 700, 1400))).toBeLessThan(0.3);
  });
  it('reaches the side it comes from first', () => {
    const gust: Gust = { age: 2, length: 10, rise: 0.3, strength: 3, way: 1, flutter: 0, beat: 1, front: 1000 };
    expect(windAt({ ...stillWind(), gust }, 0, 1400)).toBeGreaterThan(windAt({ ...stillWind(), gust }, 1400, 1400));
    const other = { ...stillWind(), gust: { ...gust, way: -1 as const } };
    expect(Math.abs(windAt(other, 1400, 1400))).toBeGreaterThan(Math.abs(windAt(other, 0, 1400)));
  });
});
