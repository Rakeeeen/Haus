import { totalOf, urgentDebtFor, type MoneyMove } from '@/domain/finance/moves';
import { logParts } from '@/domain/finance/shares';
import type { Allocations, BucketMatch } from '@/domain/finance/split';
import type { Debt, FinanceBanks, FinanceLog } from '@/domain/finance/types';

/**
 * Everything one money action does, as a single thing to write (all of it or none, SPEC 9.9): how much each balance
 * changes — never what it becomes, so two devices add up instead of one wiping the other — and the lines it adds.
 */
export interface MoneyChange {
  banks: Partial<Record<keyof FinanceBanks, number>>;
  buckets: Record<string, number>;
  logs: FinanceLog[];
  debts: Debt[];
}

/** What the log calls things, as they are named now, and where ids come from. */
export interface Names {
  bank: (id: keyof FinanceBanks) => string;
  bucket: (id: string) => string;
  id: () => string;
}

type Line = Omit<FinanceLog, 'id' | 'timestamp'>;

const cents = (n: number) => Math.round(n * 100) / 100;

const stamped = (lines: Line[], names: Names, now: Date): FinanceLog[] =>
  lines.map((line) => ({ ...line, id: names.id(), timestamp: now.toISOString() }));

/** A bucket set by hand (Match): logged like an assignment, since no bank moves. */
const matchLine = ({ bucket, delta }: BucketMatch, names: Names): Line =>
  ({ type: 'assign', amount: delta, bank: '', bucket: names.bucket(bucket), mode: 'reconcile' });

/**
 * A move in or out of a bank, with a bucket set by hand in the same step if there is one. `sms` is the key of the bank
 * message it was read from, kept on its lines.
 */
export function moveChange(move: MoneyMove | null, match: BucketMatch | null, names: Names, now: Date = new Date(), sms?: string): MoneyChange {
  const buckets: Record<string, number> = match ? { [match.bucket]: match.delta } : {};
  const lines: Line[] = match ? [matchLine(match, names)] : [];
  if (!move) return { banks: {}, buckets, logs: stamped(lines, names, now), debts: [] };

  const sign = move.type === 'deposit' ? 1 : -1;
  const total = totalOf(move);
  const parts = move.shares ?? (move.bucket ? { [move.bucket]: total } : {});
  for (const [id, part] of Object.entries(parts)) buckets[id] = cents((buckets[id] ?? 0) + sign * part);

  // A line for each bucket's part (so undoing one gives back just that), and one for what stayed free.
  lines.push(...logParts(move, total).map((part, i): Line => ({
    type: move.type,
    amount: part.amount,
    ...(move.fee && i === 0 ? { fee: move.fee } : {}),
    bank: names.bank(move.bank),
    ...(part.bucket ? { bucket: names.bucket(part.bucket) } : {}),
    mode: move.mode ?? 'manual',
    ...(move.category ? { category: move.category } : {}),
    ...(sms ? { sms } : {}),
  })));
  const debt = urgentDebtFor(move, names.id());
  return { banks: { [move.bank]: cents(sign * total) }, buckets, logs: stamped(lines, names, now), debts: debt ? [debt] : [] };
}

/** Free money into buckets (`direction` 1) or back out of them (−1): the banks don't change. */
export function assignChange(allocations: Allocations, direction: 1 | -1, names: Names, now: Date = new Date()): MoneyChange {
  const buckets: Record<string, number> = {};
  for (const [id, amount] of Object.entries(allocations)) if (amount) buckets[id] = cents(amount * direction);
  const lines = Object.entries(buckets).map(([id, amount]): Line => ({ type: 'assign', amount, bank: '', bucket: names.bucket(id), mode: 'manual' }));
  return { banks: {}, buckets, logs: stamped(lines, names, now), debts: [] };
}
