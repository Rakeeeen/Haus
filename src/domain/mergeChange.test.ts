import { describe, expect, it } from 'vitest';
import { mergeChange, same } from '@/domain/mergeChange';

describe('mergeChange', () => {
  it('keeps the days another device saved when an old copy adds today', () => {
    expect(mergeChange({}, { today: 3 }, { monday: 8, tuesday: 9 })).toEqual({ monday: 8, tuesday: 9, today: 3 });
  });

  it('keeps balances the change did not touch', () => {
    expect(mergeChange({ cib: 10, nbe: 5 }, { cib: 12, nbe: 5 }, { cib: 10, nbe: 90 })).toEqual({ cib: 12, nbe: 90 });
  });

  it('removes only what was removed from a list, and adds only what was added', () => {
    const before = [{ id: 'a' }, { id: 'b' }];
    expect(mergeChange(before, [{ id: 'b' }], [{ id: 'a' }, { id: 'b' }, { id: 'c' }])).toEqual([{ id: 'b' }, { id: 'c' }]);
    expect(mergeChange(before, [{ id: 'n' }, ...before], [{ id: 'z' }, ...before])).toEqual([{ id: 'n' }, { id: 'z' }, { id: 'a' }, { id: 'b' }]);
  });

  it('leaves the saved value alone when nothing was changed', () => {
    expect(mergeChange({}, {}, { monday: 8 })).toEqual({ monday: 8 });
  });
});

describe('same', () => {
  it('ignores the order of a map\'s keys', () => {
    expect(same({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 })).toBe(true);
    expect(same([1], [2])).toBe(false);
  });
});

describe('mergeChange with something cleared elsewhere', () => {
  it('does not bring it back by editing it', () => {
    expect(mergeChange({ running: true, timeLeft: 60 }, { running: false, timeLeft: 55 }, null)).toBeNull();
  });
  it('still lets a new one be started where there was none', () => {
    expect(mergeChange(null, { running: true }, null)).toEqual({ running: true });
  });
});

