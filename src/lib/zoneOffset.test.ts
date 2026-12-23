import { describe, expect, it } from 'vitest';
import { zoneOffsetMs } from '@/lib/zoneOffset';

describe('zoneOffsetMs', () => {
  const hour = 3_600_000;
  const winter = Date.UTC(2026, 0, 15, 12);
  const summer = Date.UTC(2026, 6, 15, 12);
  it('is zero for UTC', () => {
    expect(zoneOffsetMs('UTC', winter)).toBe(0);
  });
  it('follows daylight saving time, by the platform\'s own rules', () => {
    expect(zoneOffsetMs('Europe/London', winter)).toBe(0);
    expect(zoneOffsetMs('Europe/London', summer)).toBe(hour);
    expect(zoneOffsetMs('Africa/Cairo', winter)).toBe(2 * hour);
    expect(zoneOffsetMs('Asia/Dubai', summer)).toBe(4 * hour);
  });
});
