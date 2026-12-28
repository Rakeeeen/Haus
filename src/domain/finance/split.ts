import type { FinanceBanks, FinanceBuckets } from '@/domain/finance/types';
import type { MoneyMove } from '@/domain/finance/moves';
import { sumOf } from '@/domain/finance/insights';
import { tr } from '@/lib/i18n';

/** EGP assigned to each bucket. */
export type Allocations = Partial<Record<string, number>>;

const keysOf = (a: Allocations) => Object.keys(a);

const cents = (n: number) => Math.round(n * 100) / 100;

/**
 * Free money: what the banks hold beyond what the buckets claim. It's your own money, kept
 * in a bank on purpose — positive is normal. Negative means the buckets claim more than the
 * banks hold, i.e. something left a bank without saying which bucket paid for it.
 */
export const freeMoneyOf = (banks: FinanceBanks, buckets: FinanceBuckets) => cents(sumOf(banks) - sumOf(buckets));

const allocationTotal = (a: Allocations) => cents(keysOf(a).reduce((s, k) => s + (a[k] || 0), 0));

/** What's left of `amount` once `allocations` are taken out (negative when over-allocated). */
export const remainderOf = (amount: number, allocations: Allocations) => cents(amount - allocationTotal(allocations));

/** Bucket-only change: +1 moves free money into buckets, −1 takes money out of them (the bank already lost it). */
export function applyAssignment(buckets: FinanceBuckets, allocations: Allocations, direction: 1 | -1): FinanceBuckets {
  const next = { ...buckets };
  for (const key of keysOf(allocations)) next[key] = cents((buckets[key] || 0) + direction * (allocations[key] || 0));
  return next;
}

/** Why an assignment can't be saved, or null. `free` decides the direction: positive moves free money into buckets, negative takes it back out. */
export function assignmentError(buckets: FinanceBuckets, free: number, allocations: Allocations): string | null {
  const total = allocationTotal(allocations);
  if (total <= 0) return tr('Enter amounts');
  if (total > Math.abs(free)) return free > 0 ? tr('More than your free money') : tr('More than the shortfall');
  if (free < 0) {
    for (const key of keysOf(allocations)) if ((allocations[key] || 0) > (buckets[key] || 0)) return tr('More than the bucket holds');
  }
  return null;
}

/** The movement that makes a bank's balance equal what the bank itself says; null when they already match. */
export function matchMove(banks: FinanceBanks, bank: keyof FinanceBanks, actual: number): MoneyMove | null {
  const diff = cents(actual - (banks[bank] || 0));
  if (!Number.isFinite(diff) || diff === 0) return null;
  return { type: diff > 0 ? 'deposit' : 'withdraw', amount: Math.abs(diff), bank, bucket: null, mode: 'reconcile' };
}

/** A bucket set by hand to what it should hold: the banks don't move, only how their money is divided. */
export interface BucketMatch { bucket: string; value: number; delta: number }

export function matchBucket(buckets: FinanceBuckets, bucket: string, actual: number): BucketMatch | null {
  const delta = cents(actual - (buckets[bucket] || 0));
  if (!Number.isFinite(delta) || delta === 0 || actual < 0) return null;
  return { bucket, value: cents(actual), delta };
}

/** Why it can't be set: the buckets can't be given more than the banks hold. Taking out of one is always allowed. */
export function bucketMatchError(banks: FinanceBanks, buckets: FinanceBuckets, match: BucketMatch): string | null {
  return match.delta > 0 && freeMoneyOf(banks, { ...buckets, [match.bucket]: match.value }) < 0 ? tr('More than the banks hold') : null;
}
