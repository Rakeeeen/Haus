import { describe, expect, it } from 'vitest';
import { drawnIconName, iconValue, searchIcons, type IconRow } from '@/domain/work/pageIcons';

const rows: IconRow[] = [
  ['greenhouse', 0, 'greenhouse plant', ''],
  ['house', 0, 'house home building', ''],
  ['heart', 1, 'heart love like', ''],
];
const names = (query: string) => searchIcons(rows, query).map((r) => r[0]);

describe('drawnIconName', () => {
  it('reads a drawn icon, and leaves an emoji alone', () => {
    expect(drawnIconName(iconValue('house'))).toBe('house');
    expect(drawnIconName('🧭')).toBeNull();
    expect(drawnIconName('')).toBeNull();
  });
});

describe('searchIcons', () => {
  it('gives every icon for an empty search', () => {
    expect(names(' ')).toHaveLength(3);
  });
  it('matches the start of a word, names that start so first', () => {
    expect(names('ho')).toEqual(['house']);
    expect(names('h')).toEqual(['house', 'heart']);
  });
  it('needs every word', () => {
    expect(names('house plant')).toEqual([]);
    expect(names('home build')).toEqual(['house']);
  });
  it('reads Arabic, with or without "ال" and the hamza', () => {
    expect(names('البيت')).toEqual(['house']);
    expect(names('قلب')).toEqual(['heart']);
  });
});
