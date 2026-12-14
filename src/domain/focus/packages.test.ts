import { describe, expect, it } from 'vitest';
import { packageBreakMinutes, packageOf } from '@/domain/focus/packages';

describe('focus packages', () => {
  it('falls back to the free session for anything unknown', () => {
    expect(packageOf('45-15').focusMinutes).toBe(45);
    expect(packageOf(undefined).id).toBe('free');
    expect(packageOf('nope').id).toBe('free');
  });

  it("gives a package its own break, and less of it when stopped early", () => {
    expect(packageBreakMinutes(packageOf('45-15'), 45)).toBe(15);
    expect(packageBreakMinutes(packageOf('90-20'), 45)).toBe(10);
    expect(packageBreakMinutes(packageOf('25-5'), 1)).toBe(1);
  });

  it('keeps a fifth of the focus for the free session', () => {
    expect(packageBreakMinutes(packageOf('free'), 40)).toBe(8);
  });
});
