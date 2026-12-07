import { describe, expect, it } from 'vitest';
import { LIBRARY } from '@/constants/drill/library';

describe('the tool library', () => {
  it('has 60 tools with unique ids, ten in each group', () => {
    expect(LIBRARY).toHaveLength(60);
    expect(new Set(LIBRARY.map((t) => t.id)).size).toBe(60);
    const groups = LIBRARY.reduce<Record<string, number>>((n, t) => ({ ...n, [t.family]: (n[t.family] ?? 0) + 1 }), {});
    expect(Object.values(groups)).toEqual([10, 10, 10, 10, 10, 10]);
  });

  it('gives every tool two cases from different fields, points to tick, questions from life and reviews', () => {
    for (const t of LIBRARY) {
      expect(t.cases[0].field, t.id).not.toBe(t.cases[1].field);
      expect(t.points.length, t.id).toBeGreaterThanOrEqual(2);
      expect(t.apply.length, t.id).toBeGreaterThanOrEqual(3);
      expect(t.review.length, t.id).toBeGreaterThanOrEqual(2);
      for (const text of [t.name, t.idea, t.explain, ...t.cases.map((c) => c.story), ...t.points, ...t.apply, ...t.review.flatMap((r) => [r.text, r.why])]) {
        expect(text.trim().length, t.id).toBeGreaterThan(0);
      }
    }
  });

  it("never names the tool inside its own cases, which are shown before the name", () => {
    for (const t of LIBRARY) for (const c of t.cases) expect(c.story.includes(t.name), t.id).toBe(false);
  });

  it('starts with one tool from each group', () => {
    expect(new Set(LIBRARY.slice(0, 6).map((t) => t.family)).size).toBe(6);
  });
});
