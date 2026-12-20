import { smsKey } from '@/domain/finance/bankSms';
import { upsertById } from '@/domain/finance/collections';
import { applyMove, totalOf, urgentDebtFor, type MoneyMove } from '@/domain/finance/moves';
import { logParts } from '@/domain/finance/shares';
import { applyAssignment, applyIncome, remainderOf, repayUrgent, toPercentages, type BucketMatch } from '@/domain/finance/split';
import { TAWARRU, bucketName, removeBucket } from '@/domain/finance/buckets';
import type { Debt, PendingSms } from '@/domain/finance/types';
import type { useFinance } from '@/features/finance/useFinance';
import type { useSmsInbox } from '@/data/useSmsInbox';
import { BANK_LABELS } from '@/features/finance/components/visuals';
import type { SplitResult } from '@/features/finance/components/SplitModal';

/**
 * What the Finance page does to the money: a move in or out of a bank, a split income, an assignment, Thndr's reading, a debt,
 * a bucket removed. Each writes the parts it touches and logs itself; the page wraps them for ⌘Z.
 */
export function useMoneyActions(finance: ReturnType<typeof useFinance>, inbox: ReturnType<typeof useSmsInbox>) {
  const {
    banks, buckets, setBuckets, bucketList, setBucketList, setSplitTemplate, setThndr, debts, setDebts,
    updateBankBalance, updateBucketBalance, addLog,
  } = finance;

  const saveDebt = (debt: Debt) => setDebts(upsertById(debts ?? [], debt));


  /** A bucket's name as the log keeps it: as shown now, so a log line still reads after the bucket is renamed or removed. */
  const loggedName = (id: string) => {
    const bucket = bucketList.find((b) => b.id === id);
    return bucket ? bucketName(bucket) : id;
  };

  /** A removed bucket's money was in a bank all along: it leaves the buckets and is free again. */
  const dropBucket = async (id: string) => {
    const next = removeBucket(bucketList, buckets, id);
    await Promise.all([setBucketList(next.list), setBuckets(next.buckets)]);
  };

  /** A bucket set by hand (Match): logged like an assignment, since no bank moves. */
  const setBucketTo = async ({ bucket, value, delta }: BucketMatch) => {
    await updateBucketBalance(bucket, value);
    await addLog({ type: 'assign', amount: delta, bank: '', bucket: loggedName(bucket), mode: 'reconcile' });
  };

  /** `from` is the bank message the move was read from: it is marked in the log and leaves the list. */
  const handleMove = async (move: MoneyMove | null, from?: PendingSms, bucketMatch?: BucketMatch | null) => {
    if (bucketMatch) await setBucketTo(bucketMatch);
    if (!move) return;
    const next = applyMove(banks, buckets, move);
    await Promise.all([
      updateBankBalance(move.bank, next.banks[move.bank]),
      move.shares ? setBuckets(next.buckets)
        : move.bucket ? updateBucketBalance(move.bucket, next.buckets[move.bucket]) : Promise.resolve(),
    ]);
    // A line in the log for each bucket's part (so undoing one gives back just that), and one for what stayed free.
    for (const [i, part] of logParts(move, totalOf(move)).entries()) {
      await addLog({
        type: move.type,
        amount: part.amount,
        ...(move.fee && i === 0 ? { fee: move.fee } : {}),
        bank: BANK_LABELS[move.bank],
        ...(part.bucket ? { bucket: loggedName(part.bucket) } : {}),
        mode: move.mode ?? 'manual',
        ...(move.category ? { category: move.category } : {}),
        ...(from ? { sms: smsKey(from.text) } : {}),
      });
    }
    if (from) inbox.drop(from);
    const debt = urgentDebtFor(move, crypto.randomUUID());
    if (debt) await setDebts((prev) => [...(prev || []), debt]);
  };

  /** Thndr's share of the Future fund was changed by hand: a new reading carries the new value. */
  const saveThndr = (value: number) =>
    setThndr((prev) => [...(prev || []), { id: crypto.randomUUID(), value, timestamp: new Date().toISOString() }]);

  /** Moves free money into buckets, or takes it back out of them — the bank itself doesn't change. */
  const assignToBuckets = async (result: Extract<SplitResult, { kind: 'assign' }>) => {
    await setBuckets(applyAssignment(buckets, result.allocations, result.direction));
    for (const key of Object.keys(result.allocations)) {
      const amount = result.allocations[key];
      if (amount) await addLog({ type: 'assign', amount: amount * result.direction, bank: '', bucket: loggedName(key), mode: 'manual' });
    }
  };

  /** An income lands in a bank and is divided across buckets; what isn't given to one stays free. */
  const receiveIncome = async (result: Extract<SplitResult, { kind: 'income' }>) => {
    const next = applyIncome(banks, buckets, result);
    await Promise.all([updateBankBalance(result.bank, next.banks[result.bank]), setBuckets(next.buckets)]);

    const bank = BANK_LABELS[result.bank];
    for (const { id } of bucketList) {
      const amount = result.allocations[id];
      if (amount) await addLog({ type: 'deposit', amount, bank, bucket: loggedName(id), mode: 'split' });
    }
    const unsplit = remainderOf(result.amount, result.allocations);
    if (unsplit > 0) await addLog({ type: 'deposit', amount: unsplit, bank, mode: 'split' });

    const toTawarru = result.allocations[TAWARRU];
    if (result.repayUrgent && toTawarru) await setDebts((prev) => repayUrgent(prev || [], toTawarru).debts);
    await setSplitTemplate(toPercentages(result.allocations, result.amount));
  };

  const handleSplit = (result: SplitResult) => (result.kind === 'income' ? receiveIncome(result) : assignToBuckets(result));

  return { saveDebt, dropBucket, handleMove, saveThndr, handleSplit };
}
