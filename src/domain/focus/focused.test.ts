import { describe, expect, it } from 'vitest';
import { focusedTask } from '@/domain/focus/focused';

const idle = { mode: 'focus' as const, running: false, isOvertime: false, timeLeft: 1500, fullSeconds: 1500, taskId: 't1' };

describe('the task the focus is on', () => {
  it('is named while a session runs, rests paused or runs over', () => {
    expect(focusedTask({ ...idle, running: true })).toBe('t1');
    expect(focusedTask({ ...idle, timeLeft: 900 })).toBe('t1');
    expect(focusedTask({ ...idle, timeLeft: 0, isOvertime: true })).toBe('t1');
  });

  it('is nobody’s before a start, or in a break', () => {
    expect(focusedTask(idle)).toBeUndefined();
    expect(focusedTask({ ...idle, mode: 'break', running: true })).toBeUndefined();
  });
});
