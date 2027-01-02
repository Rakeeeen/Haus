import { describe, expect, it } from 'vitest';
import { liveFocus } from '@/domain/focus/live';
import type { FocusCheckpoint } from '@/domain/focus/session';

const NOW = 1_800_000_000_000;
const at = (over: Partial<FocusCheckpoint>): FocusCheckpoint => ({
  timeLeft: 25 * 60, overtime: 0, isOvertime: false, running: false, mode: 'focus', packageId: '25-5', at: NOW, ...over,
});

describe('liveFocus', () => {
  it('says nothing with no session on the timer, or one long left', () => {
    expect(liveFocus(null, NOW)).toBeNull();
    expect(liveFocus(at({}), NOW)).toBeNull();
    expect(liveFocus(at({ timeLeft: 600, at: NOW - 13 * 3_600_000 }), NOW)).toBeNull();
  });

  it('carries a running session forward, with its task', () => {
    expect(liveFocus(at({ running: true, timeLeft: 20 * 60, taskId: 't1', at: NOW - 60_000 }), NOW))
      .toEqual({ mode: 'focus', running: true, length: 25, done: 6, over: 0, leftSeconds: 19 * 60, overSeconds: 0, taskId: 't1' });
  });

  it('keeps a paused one where it is, and counts what ran over', () => {
    expect(liveFocus(at({ timeLeft: 10 * 60 }), NOW)).toMatchObject({ running: false, done: 15, over: 0 });
    expect(liveFocus(at({ timeLeft: 0, isOvertime: true, running: true, overtime: 7 * 60 }), NOW)).toMatchObject({ done: 25, over: 7, running: true });
  });

  it('measures a break by its own length, and says when a silent one was last seen', () => {
    expect(liveFocus(at({ mode: 'break', breakMinutes: 9, timeLeft: 5 * 60, running: true }), NOW)).toMatchObject({ mode: 'break', length: 9, done: 4 });
    expect(liveFocus(at({ running: true, timeLeft: 20 * 60, at: NOW - 10 * 60_000 }), NOW)).toMatchObject({ running: false, lastSeen: NOW - 10 * 60_000 });
  });
});
