import { describe, expect, it } from 'vitest';
import { todaysSessions } from '@/domain/focus/today';

const entry = (time: string) => ({ time, duration: 25 });

describe('today\'s sessions', () => {
  it('takes as many as today counted, from the newest', () => {
    const logs = [entry('3'), entry('2'), entry('1'), entry('yesterday')];
    expect(todaysSessions(logs, 3).map((s) => s.time)).toEqual(['3', '2', '1']);
    expect(todaysSessions(logs, 0)).toEqual([]);
  });
});
