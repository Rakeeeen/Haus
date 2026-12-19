import { useRef } from 'react';
import type { useSmsInbox } from '@/data/useSmsInbox';
import { saveBucket, type BucketInfo } from '@/domain/finance/buckets';
import type { MoneyMove } from '@/domain/finance/moves';
import type { BucketMatch } from '@/domain/finance/split';
import type { PendingSms } from '@/domain/finance/types';
import type { useFinance } from '@/features/finance/useFinance';
import { useMoneyActions } from '@/features/finance/useMoneyActions';
import { pushUndo, valueStep, type Step } from '@/lib/undoStack';
import { tr } from '@/lib/i18n';

/** Every change the Finance page makes, each one undoable with ⌘Z and redoable with ⌘⇧Z. */
export function useFinanceUndo(finance: ReturnType<typeof useFinance>, inbox: ReturnType<typeof useSmsInbox>) {
  const {
    banks, setBanks, buckets, setBuckets, bucketList, setBucketList, splitTemplate, setSplitTemplate,
    gold, setGold, thndr, setThndr, subscriptions, setSubscriptions, debts, setDebts, logs, setLogs, removeLog,
  } = finance;
  const { saveDebt, dropBucket, handleMove, saveThndr, handleSplit } = useMoneyActions(finance, inbox);

  // ⌘Z for money: each change a person makes remembers how the parts it touches were just before. Undoing puts them back and hands
  // back the step that puts back what was there a moment ago — so ⌘⇧Z does the change again.
  type Part = 'banks' | 'buckets' | 'bucketList' | 'logs' | 'debts' | 'subscriptions' | 'gold' | 'split' | 'thndr';
  const now = { banks, buckets, bucketList, logs: logs ?? [], debts: debts ?? [], subscriptions: subscriptions ?? [], gold: gold ?? [], split: splitTemplate ?? {}, thndr: thndr ?? [] };
  type Snapshot = typeof now;
  const latest = useRef(now);
  latest.current = now;
  const putBack = async (parts: readonly Part[], snap: Partial<Snapshot>) => {
    const put: Record<Part, () => unknown> = {
      banks: () => setBanks(snap.banks as Snapshot['banks']), buckets: () => setBuckets(snap.buckets as Snapshot['buckets']), bucketList: () => setBucketList(snap.bucketList as Snapshot['bucketList']), logs: () => setLogs(snap.logs as Snapshot['logs']),
      debts: () => setDebts(snap.debts as Snapshot['debts']), subscriptions: () => setSubscriptions(snap.subscriptions as Snapshot['subscriptions']),
      gold: () => setGold(snap.gold as Snapshot['gold']), split: () => setSplitTemplate(snap.split as Snapshot['split']), thndr: () => setThndr(snap.thndr as Snapshot['thndr']),
    };
    await Promise.all(parts.map((part) => put[part]()));
  };
  const pickParts = (from: Snapshot, parts: readonly Part[]) => Object.fromEntries(parts.map((p) => [p, from[p]])) as Partial<Snapshot>;
  const snapshotStep = (parts: readonly Part[], put: Partial<Snapshot>): Step => async () => {
    const current = pickParts(latest.current, parts);
    await putBack(parts, put);
    return snapshotStep(parts, current);
  };
  const undoable = <A extends unknown[], R>(label: string, parts: readonly Part[], fn: (...args: A) => R) => (...args: A): R => {
    const before = pickParts(latest.current, parts);
    const result = fn(...args);
    pushUndo({ label, undo: snapshotStep(parts, before) });
    return result;
  };
  // A move read from a bank message: taking it back also puts the message back on the list, and doing it again takes it off.
  const withMessage = (step: Step, item: PendingSms, waiting: boolean): Step => async () => {
    const inverse = await step();
    (waiting ? inbox.put : inbox.drop)(item);
    return inverse && withMessage(inverse, item, !waiting);
  };
  const handleMoveU = (move: MoneyMove | null, from?: PendingSms, bucketMatch?: BucketMatch | null) => {
    const parts: readonly Part[] = ['banks', 'buckets', 'logs', 'debts'];
    const step = snapshotStep(parts, pickParts(latest.current, parts));
    const result = handleMove(move, from, bucketMatch);
    pushUndo({ label: tr('Money move'), undo: from ? withMessage(step, from, true) : step });
    return result;
  };
  const dismissSms = (item: PendingSms) => {
    inbox.drop(item);
    pushUndo({ label: tr('Dismissed a message'), undo: valueStep((waiting: boolean) => (waiting ? inbox.put : inbox.drop)(item), false, true) });
  };
  const handleSplitU = undoable(tr('Split|undo'), ['banks', 'buckets', 'logs', 'debts', 'split'], handleSplit);
  const saveDebtU = undoable(tr('Debt change'), ['debts'], saveDebt);
  const setDebtsU = undoable(tr('Debt change'), ['debts'], setDebts);
  const setSubscriptionsU = undoable(tr('Payit change'), ['subscriptions'], setSubscriptions);
  const setGoldU = undoable(tr('Gold change'), ['gold'], setGold);
  const removeLogU = undoable(tr('Removed a log'), ['logs'], removeLog);
  const saveThndrU = undoable(tr('Thndr change'), ['thndr'], saveThndr);
  const saveBucketU = undoable(tr('Bucket change'), ['bucketList'], (bucket: BucketInfo) => setBucketList(saveBucket(bucketList, bucket)));
  const dropBucketU = undoable(tr('Removed a bucket'), ['bucketList', 'buckets'], dropBucket);

  return { handleMoveU, dismissSms, handleSplitU, saveDebtU, setDebtsU, setSubscriptionsU, setGoldU, removeLogU, saveThndrU, saveBucketU, dropBucketU };
}
