import { describe, expect, it } from 'vitest';
import { candleAt, gatherSeconds } from '@/domain/focus/candle';

const focus = { total: 1500, mode: 'focus' as const, running: true, overtime: false };

describe('the candle (SPEC 6.18)', () => {
  it('burns down over the session, its flame out while paused', () => {
    expect(candleAt({ ...focus, elapsed: 0 })).toEqual({ wax: 1, lit: true, gathering: false });
    expect(candleAt({ ...focus, elapsed: 750 })).toEqual({ wax: 0.5, lit: true, gathering: false });
    expect(candleAt({ ...focus, elapsed: 750, running: false }).lit).toBe(false);
    expect(candleAt({ ...focus, elapsed: 1500 }).wax).toBe(0);
  });

  it('gathers in overtime, then burns again, round and round', () => {
    const over = (seconds: number) => candleAt({ ...focus, overtime: true, elapsed: 1500 + seconds });
    expect(gatherSeconds(1500)).toBe(300);
    expect(over(0)).toEqual({ wax: 0, lit: false, gathering: true });
    expect(over(150)).toEqual({ wax: 0.5, lit: false, gathering: true });
    expect(over(300)).toEqual({ wax: 1, lit: true, gathering: false });
    expect(over(300 + 750)).toEqual({ wax: 0.5, lit: true, gathering: false });
    expect(over(1800 + 150)).toEqual({ wax: 0.5, lit: false, gathering: true });
  });

  it('gathers over a break, and is never more than whole', () => {
    expect(candleAt({ elapsed: 60, total: 300, mode: 'break', running: true, overtime: false })).toEqual({ wax: 0.2, lit: false, gathering: true });
    expect(candleAt({ elapsed: 900, total: 300, mode: 'break', running: false, overtime: false })).toEqual({ wax: 1, lit: false, gathering: false });
    expect(candleAt({ ...focus, total: 0, elapsed: 5 })).toEqual({ wax: 1, lit: false, gathering: false });
  });
});
