import { arrayRemove, arrayUnion, increment, writeBatch, type WriteBatch } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { reportCrash } from '@/data/reportCrash';
import { scopedDoc } from '@/data/dataScope';
import type { MoneyChange } from '@/domain/finance/change';
import { logDocOf, OLD_LOG_DOC } from '@/domain/finance/logBook';
import type { FinanceLog } from '@/domain/finance/types';

/**
 * Writes one money action in a single batch (`direction` −1 takes it back): banks, buckets, log lines, a debt, and
 * whatever `also` adds (the bank message it came from) — all of it or none (SPEC 9.9). Balances are changed by the
 * amount, so what another device did meanwhile stays. Not awaited by anyone: without a network it is kept and sent
 * later, and every open screen shows it at once.
 */
export function writeMoney(change: MoneyChange, direction: 1 | -1, also?: (batch: WriteBatch) => void): void {
  const batch = writeBatch(db);
  const updatedAt = new Date().toISOString();
  const merge = (key: string, value: unknown) => {
    const ref = scopedDoc(key);
    if (ref) batch.set(ref, { value, updatedAt }, { merge: true });
  };
  const by = (amounts: Record<string, number>) =>
    Object.fromEntries(Object.entries(amounts).map(([key, amount]) => [key, increment(direction * amount)]));
  const listed = <T,>(items: T[]) => (direction > 0 ? arrayUnion(...items) : arrayRemove(...items));

  if (Object.keys(change.banks).length) merge('finance_banks', by(change.banks as Record<string, number>));
  if (Object.keys(change.buckets).length) merge('finance_buckets', by(change.buckets));
  if (change.debts.length) merge('finance_debts', listed(change.debts));

  const months = new Map<string, FinanceLog[]>();
  change.logs.forEach((log) => months.set(logDocOf(log), [...(months.get(logDocOf(log)) ?? []), log]));
  months.forEach((lines, key) => merge(key, listed(lines)));
  // A line taken out may be one from before the months: it is looked for there too.
  if (direction < 0 && change.logs.length) merge(OLD_LOG_DOC, arrayRemove(...change.logs));

  also?.(batch);
  batch.commit().catch((error) => { console.error('Money write failed:', error); reportCrash(error, 'Money write failed'); });
}
