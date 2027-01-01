import { describe, expect, it } from 'vitest';
import { LASTS, heaviness, spellsOf, type DayParts } from '@/ui/rain/rainWeather';
import { skyAt } from '@/ui/rain/rainNow';

const day: DayParts = { fajr: 300, sunrise: 390, dhuhr: 720, asr: 900, isha: 1140 };
const month = Array.from({ length: 31 }, (_, i) => spellsOf(20270101 + i, day));

describe('the weather', () => {
  it('fills the day with spells that each last as long as their kind does', () => {
    for (const spells of month) {
      expect(spells[0].from).toBe(0);
      expect(spells[spells.length - 1].to).toBe(24 * 60);
      spells.slice(0, -1).forEach((spell, i) => {
        expect(spell.to).toBe(spells[i + 1].from);
        const [least, most] = LASTS[spell.kind];
        expect(spell.to - spell.from).toBeGreaterThanOrEqual(least - 1e-6);
        expect(spell.to - spell.from).toBeLessThanOrEqual(most + 1e-6);
      });
    }
  });
  it('lets a downpour grow only out of a steady rain, and uses every kind', () => {
    const all = month.flatMap((spells) => spells.map((spell, i) => [spell.kind, spells[i - 1]?.kind]));
    expect(all.filter(([kind, before]) => kind === 'downpour' && before && before !== 'steady')).toEqual([]);
    expect(new Set(all.map(([kind]) => kind)).size).toBe(4);
  });
  it('is the same for the same moment', () => {
    const now = new Date(2027, 0, 5, 17, 30);
    expect(skyAt(day, now)).toEqual(skyAt({ ...day }, new Date(now)));
  });
  it('turns from one spell to the next without a jump, over midnight too', () => {
    const from = new Date(2027, 0, 1, 0, 0).getTime();
    let before = skyAt(day, new Date(from - 5000)).births;
    for (let s = 0; s < 2 * 24 * 3600; s += 5) {
      const now = skyAt(day, new Date(from + s * 1000)).births;
      expect(Math.abs(Math.log(now / before))).toBeLessThan(0.35);
      before = now;
    }
  });
  it('weighs heavy rain towards the night and dawn, and away from noon', () => {
    expect(heaviness(360, day)).toBeGreaterThan(heaviness(600, day));
    expect(heaviness(1300, day)).toBeGreaterThan(heaviness(800, day));
  });
});
