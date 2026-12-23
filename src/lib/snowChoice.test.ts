// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { setSnow, snowOn, snowSeason } from '@/lib/snowChoice';

const winter = new Date('2026-12-23T12:00:00');
const summer = new Date('2026-07-01T12:00:00');

beforeEach(() => localStorage.clear());

describe('the snow', () => {
  it('falls all winter until someone turns it off', () => {
    expect(snowOn(winter)).toBe(true);
    setSnow(false);
    expect(snowOn(winter)).toBe(false);
    setSnow(true);
    expect(snowOn(winter)).toBe(true);
  });

  it('is gone outside winter whatever was chosen', () => {
    setSnow(true);
    expect(snowSeason(summer)).toBe(false);
    expect(snowOn(summer)).toBe(false);
  });
});
