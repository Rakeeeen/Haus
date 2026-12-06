import { describe, expect, it } from 'vitest';
import { withoutUndefined } from '@/domain/withoutUndefined';

describe('withoutUndefined', () => {
  it('drops undefined fields at any depth', () => {
    expect(withoutUndefined({ a: 1, notes: undefined, deep: { x: undefined, y: 2 } })).toEqual({ a: 1, deep: { y: 2 } });
    expect(Object.keys(withoutUndefined([{ id: '1', notes: undefined }])[0])).toEqual(['id']);
  });
  it('leaves other values alone', () => {
    expect(withoutUndefined(null)).toBeNull();
    expect(withoutUndefined(5)).toBe(5);
    expect(withoutUndefined('')).toBe('');
    expect(withoutUndefined([1, undefined])).toEqual([1, null]);
  });
});
