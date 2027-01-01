// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { rainOn, setRain } from '@/lib/rainChoice';

beforeEach(() => localStorage.clear());

describe('the rain', () => {
  it('falls in full until someone turns it off, and again when turned back on', () => {
    localStorage.setItem('haus_perf', 'full');
    expect(rainOn()).toBe(true);
    setRain(false);
    expect(rainOn()).toBe(false);
    setRain(true);
    expect(rainOn()).toBe(true);
  });

  it('waits to be asked for on a device running light', () => {
    localStorage.setItem('haus_perf', 'light');
    expect(rainOn()).toBe(false);
    setRain(true);
    expect(rainOn()).toBe(true);
  });
});
