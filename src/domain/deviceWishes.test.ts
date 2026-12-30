import { describe, expect, it } from 'vitest';
import { dueWishes } from '@/domain/deviceWishes';

describe('what was asked of every device', () => {
  it('is done once: only what was asked after the last time', () => {
    const wishes = { theme: { to: 'dark', at: '2026-12-30T10:00:00Z' }, sound: { to: false, at: '2026-12-30T09:00:00Z' } };
    expect(dueWishes(wishes, {})).toEqual([['theme', 'dark'], ['sound', false]]);
    expect(dueWishes(wishes, { theme: '2026-12-30T10:00:00Z', sound: '2026-12-30T09:00:00Z' })).toEqual([]);
  });
});
