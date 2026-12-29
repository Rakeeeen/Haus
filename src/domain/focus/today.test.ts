import { describe, expect, it } from 'vitest';
import { byTask, todaysSessions } from '@/domain/focus/today';

const entry = (time: string) => ({ time, duration: 25 });

describe('today\'s sessions', () => {
  it('takes as many as today counted, from the newest', () => {
    const logs = [entry('3'), entry('2'), entry('1'), entry('yesterday')];
    expect(todaysSessions(logs, 3, 'Mon').map((s) => s.time)).toEqual(['3', '2', '1']);
    expect(todaysSessions(logs, 0, 'Mon')).toEqual([]);
  });
  // SPEC 6.15: by the day each line says, whatever the count holds.
  it('goes by each line’s day once lines say one', () => {
    const logs = [{ ...entry('now'), day: 'Mon' }, entry('earlier today'), { ...entry('last night'), day: 'Sun' }];
    expect(todaysSessions(logs, 2, 'Mon').map((s) => s.time)).toEqual(['now', 'earlier today']);
    expect(todaysSessions(logs, 0, 'Mon').map((s) => s.time)).toEqual(['now']);
  });
});

describe('byTask', () => {
  it('adds a task’s sessions into one line, latest worked on first', () => {
    const log = [
      { time: '14:00', duration: 25, taskId: 'a' },
      { time: '13:00', duration: 10 },
      { time: '12:00', duration: 25, taskId: 'b' },
      { time: '11:00', duration: 50, taskId: 'a' },
    ];
    expect(byTask(log)).toEqual([
      { taskId: 'a', minutes: 75, sessions: 2, lastTime: '14:00' },
      { taskId: undefined, minutes: 10, sessions: 1, lastTime: '13:00' },
      { taskId: 'b', minutes: 25, sessions: 1, lastTime: '12:00' },
    ]);
  });
});
