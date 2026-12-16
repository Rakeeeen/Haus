import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BUCKET_LIST, balancesOf, bucketNameError, canRemoveBucket, iconForName, removeBucket, saveBucket,
} from '@/domain/finance/buckets';

describe('iconForName', () => {
  it('picks the drawing whose word is in the name, in Arabic written loosely or in English', () => {
    expect(iconForName('فلوس السفر')).toBe('plane');
    expect(iconForName('العربيّة')).toBe('car');
    expect(iconForName('شبكة الجواز')).toBe('ring');
    expect(iconForName('New Laptop')).toBe('laptop');
  });

  it('gives a name it does not know the same plain drawing every time, preferring one no bucket wears', () => {
    expect(iconForName('حاجات')).toBe(iconForName('حاجات'));
    expect(['jar', 'star', 'gift', 'heart']).toContain(iconForName('حاجات'));
    expect(iconForName('xyz', ['jar', 'star', 'gift'])).toBe('heart');
  });
});

describe('bucketNameError', () => {
  it('needs a name that no other bucket has, in either language', () => {
    expect(bucketNameError('  ', DEFAULT_BUCKET_LIST)).not.toBeNull();
    expect(bucketNameError('future', DEFAULT_BUCKET_LIST)).not.toBeNull();
    expect(bucketNameError('Future', DEFAULT_BUCKET_LIST, 'mustaqbal')).toBeNull();
    expect(bucketNameError('السفر', DEFAULT_BUCKET_LIST)).toBeNull();
  });
});

describe('saveBucket and removeBucket', () => {
  it('adds a new bucket at the end and changes one in its place', () => {
    const added = saveBucket(DEFAULT_BUCKET_LIST, { id: 'b1', name: 'السفر', icon: 'plane' });
    expect(added.map((b) => b.id)).toEqual(['mustaqbal', 'tawarr2', 'basmala', 'sadaqa', 'b1']);
    const renamed = saveBucket(added, { id: 'basmala', name: 'رمضان', icon: 'crescent' });
    expect(renamed[2]).toEqual({ id: 'basmala', name: 'رمضان', icon: 'crescent' });
    expect(renamed).toHaveLength(5);
  });

  it('removing one frees its money: the balance leaves the buckets, the banks are untouched', () => {
    const { list, buckets } = removeBucket(DEFAULT_BUCKET_LIST, { mustaqbal: 10, sadaqa: 300 }, 'sadaqa');
    expect(list.map((b) => b.id)).toEqual(['mustaqbal', 'tawarr2', 'basmala']);
    expect(buckets).toEqual({ mustaqbal: 10 });
  });

  it('keeps Future: the gold and Thndr count into it', () => {
    expect(canRemoveBucket('mustaqbal')).toBe(false);
    expect(removeBucket(DEFAULT_BUCKET_LIST, { mustaqbal: 10 }, 'mustaqbal').list).toHaveLength(4);
  });
});

describe('balancesOf', () => {
  it('has every bucket in the list, at 0 when none is stored, and nothing else', () => {
    expect(balancesOf(DEFAULT_BUCKET_LIST.slice(0, 2), { tawarr2: 5, gone: 9 })).toEqual({ mustaqbal: 0, tawarr2: 5 });
  });
});
