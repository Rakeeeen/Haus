import { describe, it, expect } from 'vitest';
import { CHEERS, cheerFor, cheerMoment, drawCheer, validBag, type CheerBag } from '@/domain/work/cheers';
import { normalizeTask } from '@/domain/work/sharing';

const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

describe('CHEERS', () => {
  it('has fifty different sentences', () => {
    expect(CHEERS).toHaveLength(50);
    expect(new Set(CHEERS).size).toBe(50);
  });
});

describe('drawCheer', () => {
  it('shows every sentence once before any repeats', () => {
    const random = seeded(7);
    let bag: CheerBag | null = null;
    const seen: number[] = [];
    for (let i = 0; i < 50; i++) { bag = drawCheer(bag, random); seen.push(bag.current); }
    expect([...seen].sort((a, b) => a - b)).toEqual(Array.from({ length: 50 }, (_, i) => i));
  });

  it('reshuffles afterwards in a new order, never starting with the sentence just shown', () => {
    const random = seeded(3);
    let bag: CheerBag | null = null;
    const first: number[] = [], second: number[] = [];
    for (let i = 0; i < 50; i++) { bag = drawCheer(bag, random); first.push(bag.current); }
    for (let i = 0; i < 50; i++) { bag = drawCheer(bag, random); second.push(bag.current); }
    expect(second).not.toEqual(first);
    expect(second[0]).not.toBe(first[49]);
    expect(new Set(second).size).toBe(50);
  });

  it('never shows the same sentence twice in a row, even with a stubborn random', () => {
    let bag: CheerBag | null = null;
    let last = -1;
    for (let i = 0; i < 120; i++) { bag = drawCheer(bag, () => 0); expect(bag.current).not.toBe(last); last = bag.current; }
  });
});

describe('validBag', () => {
  it('accepts a real pile and rejects the rest', () => {
    expect(validBag({ remaining: [1, 2], current: 3 })).toEqual({ remaining: [1, 2], current: 3 });
    expect(validBag({ remaining: [1, 99], current: 3 })).toBeNull();
    expect(validBag({ remaining: 'x', current: 3 })).toBeNull();
    expect(validBag(null)).toBeNull();
  });
});

describe('cheerMoment', () => {
  const done = (id: string, doneAt: string, who = 'owner') => normalizeTask({ id, status: 'done', doneAt, assigneeUids: [who] });
  const morning = new Date(2026, 10, 29, 9);

  it('changes with a new day and with a new finish, and not otherwise', () => {
    const tasks = [done('a', '2026-11-28T10:00:00Z')];
    const first = cheerMoment(tasks, 'owner', morning);
    expect(cheerMoment(tasks, 'owner', new Date(2026, 10, 29, 22))).toBe(first);
    expect(cheerMoment(tasks, 'owner', new Date(2026, 10, 30, 9))).not.toBe(first);
    expect(cheerMoment([...tasks, done('b', '2026-11-29T08:00:00Z')], 'owner', morning)).not.toBe(first);
  });

  it('ignores what someone else finished, unless everyone\'s tasks are shown', () => {
    const tasks = [done('a', '2026-11-28T10:00:00Z')];
    const withGuest = [...tasks, done('g', '2026-11-29T08:00:00Z', 'g1')];
    expect(cheerMoment(withGuest, 'owner', morning)).toBe(cheerMoment(tasks, 'owner', morning));
    expect(cheerMoment(withGuest, undefined, morning)).not.toBe(cheerMoment(tasks, undefined, morning));
  });
});

describe('cheerFor', () => {
  it('keeps the sentence for the same moment and draws another for a new one', () => {
    const start: CheerBag = { remaining: [5, 6], current: 1 };
    const first = cheerFor(start, 'monday');
    expect(first).toEqual({ remaining: [6], current: 5, moment: 'monday' });
    expect(cheerFor(first, 'monday')).toBe(first);
    expect(cheerFor(first, 'tuesday').current).toBe(6);
  });
});

