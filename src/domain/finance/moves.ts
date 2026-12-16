import { TAWARRU } from '@/domain/finance/buckets';
import type { Debt, FinanceBanks, FinanceBuckets } from '@/domain/finance/types';
import { tr } from '@/lib/i18n';

export interface MoneyMove {
  type: 'deposit' | 'withdraw';
  amount: number;
  bank: keyof FinanceBanks;
  /** A bucket is just an optional tag on the same movement — it changes by the same amount. */
  bucket: string | null;
  /** `reconcile` marks a correction made by matching the bank's own balance. */
  mode?: 'manual' | 'reconcile';
  /** What the movement was for, shown in the logs (e.g. 'Thndr'). */
  category?: string;
  /** What sending it costs (InstaPay), taken from the same bank and bucket on a withdrawal. */
  fee?: number;
}

const cents = (n: number) => Math.round(n * 100) / 100;

/** What actually moves: a withdrawal takes its fee along; a deposit is what arrived. */
export const totalOf = (move: MoneyMove) => (move.type === 'withdraw' ? cents(move.amount + (move.fee ?? 0)) : move.amount);

/** Why a move can't be made, or null when it can. Mirrors the Discord bot's rules. */
export function moveError(move: MoneyMove, banks: FinanceBanks, buckets: FinanceBuckets): string | null {
  if (!Number.isFinite(move.amount) || move.amount <= 0) return tr('Enter an amount');
  if (move.type === 'withdraw') {
    const total = totalOf(move);
    const held = cents(banks[move.bank] || 0);
    if (total > held) return move.amount > held ? tr('More than the bank holds') : tr('The bank can\'t cover the fee');
    if (!move.bucket) return null;
    const tagged = cents(buckets[move.bucket] || 0);
    if (total > tagged) return move.amount > tagged ? tr('More than the bucket holds') : tr('The bucket can\'t cover the fee');
  }
  return null;
}

/** The balances after a move, rounded to cents. Doesn't mutate its inputs. */
export function applyMove(
  banks: FinanceBanks,
  buckets: FinanceBuckets,
  move: MoneyMove,
): { banks: FinanceBanks; buckets: FinanceBuckets } {
  const delta = move.type === 'deposit' ? move.amount : -totalOf(move);
  return {
    banks: { ...banks, [move.bank]: cents((banks[move.bank] || 0) + delta) },
    buckets: move.bucket ? { ...buckets, [move.bucket]: cents((buckets[move.bucket] || 0) + delta) } : buckets,
  };
}

/** Taking money out of Tawarru' (the urgent fund) is a loan from yourself, so it's logged as a debt. */
export function urgentDebtFor(move: MoneyMove, id: string): Debt | null {
  if (move.type !== 'withdraw' || move.bucket !== TAWARRU) return null;
  return {
    id,
    personName: 'Urgent',
    amount: totalOf(move),
    type: 'owed_by_me',
  };
}
