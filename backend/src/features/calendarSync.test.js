import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCalendarSync, HEARTBEAT_MS, SYNC_EVERY_MS } from './calendarSync.js';

const quiet = () => ({ log: vi.fn(), error: vi.fn() });
const BLOCKS = [{ id: 'a', title: 'Start', start: 's', end: 'e' }];

describe('createCalendarSync', () => {
  let sync;
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 10, 28, 8, 0)); });
  afterEach(() => { sync?.stop(); vi.useRealTimers(); });

  it('saves what it first reads, then only a change or the hourly heartbeat', async () => {
    let blocks = BLOCKS;
    const read = vi.fn(async () => blocks);
    const save = vi.fn(async () => {});
    sync = createCalendarSync({ read, save, log: quiet() });
    await sync.start();
    expect(save).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(SYNC_EVERY_MS);
    expect(read).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenCalledTimes(1);
    blocks = [...BLOCKS, { id: 'b', title: 'End', start: 's2', end: 'e2' }];
    await vi.advanceTimersByTimeAsync(SYNC_EVERY_MS);
    expect(save).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(HEARTBEAT_MS);
    expect(save).toHaveBeenCalledTimes(3);
  });

  it('keeps trying after a failure and says when it is back', async () => {
    const read = vi.fn().mockRejectedValueOnce(new Error('offline')).mockRejectedValueOnce(new Error('offline')).mockResolvedValue(BLOCKS);
    const save = vi.fn(async () => {});
    const log = quiet();
    sync = createCalendarSync({ read, save, log });
    await sync.start();
    expect(save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(read).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(save).toHaveBeenCalledTimes(1);
    expect(log.error).toHaveBeenCalledTimes(1);
    expect(log.log.mock.calls.flat().join(' ')).toContain('read again');
  });

  it('tries again when saving fails, and saves on that next try', async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error('quota')).mockResolvedValue();
    sync = createCalendarSync({ read: async () => BLOCKS, save, log: quiet() });
    await sync.start();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(save).toHaveBeenCalledTimes(2);
  });

  it('reads at once when the Mac wakes from sleep', async () => {
    const read = vi.fn(async () => BLOCKS);
    sync = createCalendarSync({ read, save: async () => {}, log: quiet() });
    await sync.start();
    // The clock jumps (asleep) while the timers did not run; the next minute-tick sees the gap.
    vi.setSystemTime(new Date(2026, 10, 28, 11, 0));
    await vi.advanceTimersByTimeAsync(60_000);
    expect(read).toHaveBeenCalledTimes(2);
  });
});
