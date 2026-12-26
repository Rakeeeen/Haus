import { describe, expect, it } from 'vitest';
import { beatScale, dropGlow, heightsOf, phaseIn, rhythmOf, runOf } from '@/domain/health/pulse';

describe('the beat', () => {
  it('swells the heart twice and leaves it at rest', () => {
    expect(beatScale(0)).toBe(1);
    expect(beatScale(0.08)).toBeCloseTo(1.05);
    expect(beatScale(0.25)).toBeCloseTo(1.03);
    expect(beatScale(0.7)).toBe(1);
    expect(beatScale(1)).toBe(1);
  });
  it('lights a drop and lets it fade, whatever turn it is on', () => {
    expect(dropGlow(0.12)).toBeCloseTo(1);
    expect(dropGlow(-0.88)).toBeCloseTo(1);
    expect(dropGlow(0.8)).toBeCloseTo(0.15);
  });
});

describe('the rhythm', () => {
  const now = new Date(2026, 2, 2, 14, 0);
  const watch = (minutesAgo: number) => ({ readAt: '', nights: [], days: {}, usual: { 14: 68 }, heart: { bpm: 80, at: new Date(now.getTime() - minutesAgo * 60_000).toISOString(), recent: [60, 120], trend: [70, 90] } });

  it('plays his last readings while fresh, then what is usual at this hour', () => {
    expect(rhythmOf(watch(5), now)).toEqual({ rates: [60, 120], trace: [70, 90], expected: false });
    expect(rhythmOf(watch(45), now)).toEqual({ rates: [68], trace: [68], expected: true });
    expect(rhythmOf({ ...watch(45), usual: {} }, now)).toEqual({ rates: [80], trace: [80], expected: true });
    expect(rhythmOf(null, now)).toBeNull();
  });

  it('stands a beat by its rate, without blowing up a still heart', () => {
    expect(heightsOf([60, 100])).toEqual([0, 1]);
    expect(heightsOf([80, 80])).toEqual([0.5, 0.5]);
  });

  it('gives each beat its own length and starts over', () => {
    const run = runOf([60, 120]);
    expect(run.total).toBeCloseTo(1.5);
    expect(phaseIn(run, 0.5)).toBeCloseTo(0.5);
    expect(phaseIn(run, 1.25)).toBeCloseTo(0.5);
    expect(phaseIn(run, 1.5 + 0.25)).toBeCloseTo(0.25);
  });
});
