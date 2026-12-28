import { describe, it, expect } from 'vitest';
import {
  bucketMatchError, matchBucket,
  remainderOf, applyAssignment, assignmentError, matchMove,
  freeMoneyOf,
} from '@/domain/finance/split';
import type { FinanceBanks, FinanceBuckets } from '@/domain/finance/types';

const banks: FinanceBanks = { cib: 1000, ahly_main: 500, ahly_meeza: 0, bm: 0 };
const buckets: FinanceBuckets = { tawarr2: 400, mustaqbal: 900, basmala: 0, sadaqa: 0 };

describe('freeMoneyOf', () => {
  it('is what the banks hold beyond what the buckets claim — negative when they claim more', () => {
    expect(freeMoneyOf(banks, buckets)).toBe(200);
    expect(freeMoneyOf({ ...banks, cib: 400 }, buckets)).toBe(-400);
  });
});

describe('assigning', () => {
  it('leaves over what no bucket was given', () => {
    expect(remainderOf(200, { basmala: 150 })).toBe(50);
  });

  it('moves buckets only, either way', () => {
    expect(applyAssignment(buckets, { basmala: 150 }, 1).basmala).toBe(150);
    expect(applyAssignment(buckets, { mustaqbal: 100 }, -1).mustaqbal).toBe(800);
  });
});

describe('validation', () => {
  it('assignment: positive moves free money into buckets, negative takes back out of what a bucket holds', () => {
    expect(assignmentError(buckets, 200, {})).toBe('Enter amounts');
    expect(assignmentError(buckets, 200, { basmala: 201 })).toBe('More than your free money');
    expect(assignmentError(buckets, 200, { basmala: 200 })).toBeNull();
    expect(assignmentError(buckets, -300, { mustaqbal: 301 })).toBe('More than the shortfall');
    expect(assignmentError(buckets, -300, { basmala: 100 })).toBe('More than the bucket holds');
    expect(assignmentError(buckets, -300, { mustaqbal: 300 })).toBeNull();
  });
});

describe('matchMove', () => {
  it('is the movement that makes the bank equal what it really holds', () => {
    expect(matchMove(banks, 'cib', 1250)).toEqual({ type: 'deposit', amount: 250, bank: 'cib', bucket: null, mode: 'reconcile' });
    expect(matchMove(banks, 'cib', 700)).toMatchObject({ type: 'withdraw', amount: 300 });
  });
  it('null when it already matches', () => {
    expect(matchMove(banks, 'cib', 1000)).toBeNull();
  });
});

describe('matching a bucket', () => {
  const buckets = { tawarr2: 300, mustaqbal: 200, basmala: 0, sadaqa: 0 };
  const held = { cib: 1000, ahly_main: 0, ahly_meeza: 0, bm: 0 };

  it('says by how much it changes, or nothing when it already holds that', () => {
    expect(matchBucket(buckets, 'tawarr2', 120.5)).toEqual({ bucket: 'tawarr2', value: 120.5, delta: -179.5 });
    expect(matchBucket(buckets, 'basmala', 0)).toBeNull();
    expect(matchBucket(buckets, 'tawarr2', -1)).toBeNull();
  });

  it('will not fill a bucket past what the banks hold, and always lets money out', () => {
    expect(bucketMatchError(held, buckets, matchBucket(buckets, 'basmala', 500)!)).toBeNull();
    expect(bucketMatchError(held, buckets, matchBucket(buckets, 'basmala', 501)!)).toBe('More than the banks hold');
    expect(bucketMatchError({ ...held, cib: 100 }, buckets, matchBucket(buckets, 'tawarr2', 250)!)).toBeNull();
  });
});
