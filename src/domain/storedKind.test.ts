import { describe, expect, it } from 'vitest';
import { sameKind, wrongKind } from '@/domain/storedKind';

describe('what was saved', () => {
  it('is used when it is the kind of thing kept under that name', () => {
    expect(sameKind([1], [])).toBe(true);
    expect(sameKind({ a: 1 }, {})).toBe(true);
    expect(sameKind(3, 0)).toBe(true);
    expect(sameKind(undefined, [])).toBe(true);
  });

  it('is not when it is another kind, or nothing at all', () => {
    expect(sameKind({}, [])).toBe(false);
    expect(sameKind([], {})).toBe(false);
    expect(sameKind('3', 0)).toBe(false);
    expect(sameKind(null, [])).toBe(false);
  });

  it('can be anything where the value starts empty', () => {
    expect(sameKind({ x: 1 }, null)).toBe(true);
    expect(sameKind(null, null)).toBe(true);
  });

  it('is named without what is in it', () => {
    expect(wrongKind('finance_debts', { secret: 1 }, [])).toBe('Stored finance_debts is a object, not a list: left as it is');
  });
});
