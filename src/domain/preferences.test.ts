import { describe, expect, it } from 'vitest';
import { choosePreference, shouldCarryOver, withPreference } from './preferences';

const isView = (value: unknown): value is 'board' | 'table' => value === 'board' || value === 'table';

describe('choosePreference', () => {
  it("takes the account's choice over this device's", () => {
    expect(choosePreference({ view: 'table' }, 'view', 'board', isView, 'board')).toBe('table');
  });
  it("falls back to the device's old choice, then to the default", () => {
    expect(choosePreference({}, 'view', 'table', isView, 'board')).toBe('table');
    expect(choosePreference({}, 'view', undefined, isView, 'board')).toBe('board');
  });
  it('skips a choice that is no longer valid', () => {
    expect(choosePreference({ view: 'grid' }, 'view', 'table', isView, 'board')).toBe('table');
    expect(choosePreference({ view: 'grid' }, 'view', 'grid', isView, 'board')).toBe('board');
  });
});

describe('shouldCarryOver', () => {
  it("carries a valid device choice to an account that hasn't one", () => {
    expect(shouldCarryOver({}, 'view', 'table', isView)).toBe(true);
  });
  it('not when the account has a word, or the device has nothing valid', () => {
    expect(shouldCarryOver({ view: 'board' }, 'view', 'table', isView)).toBe(false);
    expect(shouldCarryOver({}, 'view', undefined, isView)).toBe(false);
    expect(shouldCarryOver({}, 'view', 'grid', isView)).toBe(false);
  });
});

describe('withPreference', () => {
  it('sets one choice and keeps the others', () => {
    const before = { view: 'board', day: 'today' };
    const after = withPreference(before, 'view', 'table');
    expect(after).toEqual({ view: 'table', day: 'today' });
    expect(before.view).toBe('board');
  });
});
