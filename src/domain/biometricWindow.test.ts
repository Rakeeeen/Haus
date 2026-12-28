import { describe, expect, it } from 'vitest';
import { BIOMETRIC_IDLE_MS, isBiometricFresh, parseUsedAt } from '@/domain/biometricWindow';

const now = new Date('2026-12-15T12:00:00Z');
const ago = (ms: number) => now.getTime() - ms;

describe('how long a fingerprint counts', () => {
  it('lasts through use, and runs out after an hour left alone', () => {
    expect(isBiometricFresh(ago(60_000), now)).toBe(true);
    expect(isBiometricFresh(ago(BIOMETRIC_IDLE_MS - 1), now)).toBe(true);
    expect(isBiometricFresh(ago(BIOMETRIC_IDLE_MS), now)).toBe(false);
    expect(BIOMETRIC_IDLE_MS).toBe(3_600_000);
  });

  it('asks when nothing was kept, or the kept time is ahead of the clock', () => {
    expect(isBiometricFresh(null, now)).toBe(false);
    expect(isBiometricFresh(now.getTime() + 1, now)).toBe(false);
  });

  it('reads what the device kept', () => {
    expect(parseUsedAt('1765800000000')).toBe(1765800000000);
    expect(parseUsedAt(null)).toBeNull();
    expect(parseUsedAt('')).toBeNull();
    expect(parseUsedAt('true')).toBeNull();
    expect(parseUsedAt('-5')).toBeNull();
  });
});
