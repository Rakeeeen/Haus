import { describe, expect, it } from 'vitest';
import { ECG, ecgPath } from '@/domain/health/ecg';

const points = (path: string) => [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);

describe('a beat on the monitor', () => {
  it('starts and ends on the resting line, inside its box, however short or fast', () => {
    for (const width of [60, 150, 260]) for (const strength of [0, 1]) {
      const drawn = points(ecgPath(width, strength));
      expect(drawn[0]).toEqual([0, ECG.base]);
      expect(drawn[drawn.length - 1]).toEqual([width, ECG.base]);
      expect(drawn.every(([x, y]) => x >= 0 && x <= width && y >= 0 && y <= ECG.height)).toBe(true);
    }
  });

  it('goes higher and deeper for a faster beat, and by nothing but the reading', () => {
    const reach = (strength: number) => { const ys = points(ecgPath(180, strength)).map(([, y]) => y); return Math.max(...ys) - Math.min(...ys); };
    expect(reach(1)).toBeGreaterThan(reach(0));
    expect(ecgPath(180, 0.4)).toBe(ecgPath(180, 0.4));
  });
});
