import { describe, expect, it } from 'vitest';
import { BIOMETRIC_WINDOW_MS, isBiometricFresh, parseClearedAt } from '@/domain/biometricWindow';

const now = new Date('2026-12-15T12:00:00Z');
const ago = (ms: number) => now.getTime() - ms;

describe('how long a fingerprint counts', () => {
  it('counts for three hours, then asks again', () => {
    expect(isBiometricFresh(ago(60_000), now)).toBe(true);
    expect(isBiometricFresh(ago(BIOMETRIC_WINDOW_MS - 1), now)).toBe(true);
    expect(isBiometricFresh(ago(BIOMETRIC_WINDOW_MS), now)).toBe(false);
  });

  it('asks when nothing was kept, or the kept time is ahead of the clock', () => {
    expect(isBiometricFresh(null, now)).toBe(false);
    expect(isBiometricFresh(now.getTime() + 1, now)).toBe(false);
  });

  it('reads what the device kept', () => {
    expect(parseClearedAt('1765800000000')).toBe(1765800000000);
    expect(parseClearedAt(null)).toBeNull();
    expect(parseClearedAt('')).toBeNull();
    expect(parseClearedAt('true')).toBeNull();
    expect(parseClearedAt('-5')).toBeNull();
  });
});
