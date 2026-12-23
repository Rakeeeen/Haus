import { describe, expect, it } from 'vitest';
import { pageOf } from '@/domain/paging';

const eleven = Array.from({ length: 11 }, (_, i) => i);

describe('a page of a list', () => {
  it('holds its share, and says how many there are', () => {
    expect(pageOf(eleven, 0, 5)).toEqual({ items: [0, 1, 2, 3, 4], page: 0, pages: 3 });
    expect(pageOf(eleven, 2, 5).items).toEqual([10]);
  });

  it('never asks for a page that is not there', () => {
    expect(pageOf(eleven.slice(0, 10), 2, 5).page).toBe(1);
    expect(pageOf([], 3, 5)).toEqual({ items: [], page: 0, pages: 1 });
  });
});
