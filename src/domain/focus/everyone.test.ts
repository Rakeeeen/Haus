import { describe, expect, it } from 'vitest';
import { mergeTaskTime, sharesOn } from '@/domain/focus/everyone';

const hamed = { a: { minutes: 30, sessions: 1, days: { '2026-12-14': 30 } } };
const sara = { a: { minutes: 45, sessions: 2, days: { '2026-12-14': 20, '2026-12-15': 25 } }, b: { minutes: 10, sessions: 1 } };
const people = [{ key: 'me', name: 'You', time: hamed }, { key: 'g1', name: 'Sara', time: sara }, { key: 'g2', name: 'Omar', time: {} }];

describe('mergeTaskTime', () => {
  it('adds everyone up, task by task and day by day', () => {
    expect(mergeTaskTime([hamed, sara])).toEqual({
      a: { minutes: 75, sessions: 3, days: { '2026-12-14': 50, '2026-12-15': 25 } },
      b: { minutes: 10, sessions: 1, days: {} },
    });
    expect(hamed.a.minutes).toBe(30);
  });
});

describe('sharesOn', () => {
  it('lists who worked on the tasks, the most first, leaving out who did not', () => {
    expect(sharesOn(people, ['a', 'b'])).toEqual([
      { key: 'g1', name: 'Sara', minutes: 55, sessions: 3 },
      { key: 'me', name: 'You', minutes: 30, sessions: 1 },
    ]);
    expect(sharesOn(people, ['none'])).toEqual([]);
  });
});
