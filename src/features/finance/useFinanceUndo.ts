import { useRef } from 'react';
import type { useSmsInbox } from '@/data/useSmsInbox';
import { removeBucket, saveBucket, type BucketInfo } from '@/domain/finance/buckets';
import { upsertById } from '@/domain/finance/collections';
import type { Debt, PendingSms } from '@/domain/finance/types';
import type { useFinance } from '@/features/finance/useFinance';
import { useMoneyActions } from '@/features/finance/useMoneyActions';
import { pushUndo, valueStep, type Step } from '@/lib/undoStack';
import { tr } from '@/lib/i18n';

/** Every change the Finance page makes, each one undoable with ⌘Z and redoable with ⌘⇧Z. */
export function useFinanceUndo(finance: ReturnType<typeof useFinance>, inbox: ReturnType<typeof useSmsInbox>) {
  const {
    buckets, setBuckets, bucketList, setBucketList,
    gold, setGold, thndr, setThndr, subscriptions, setSubscriptions, debts, setDebts,
  } = finance;
  const { handleMoveU, assignU, removeLogU } = useMoneyActions(finance, inbox);

  // ⌘Z for the lists he edits: each change remembers how the parts it touches were just before. Undoing puts them back and
  // hands back the step that puts back what was there a moment ago — so ⌘⇧Z does the change again.
  type Part = 'bucketList' | 'debts' | 'subscriptions' | 'gold' | 'thndr';
  const now = { bucketList, debts: debts ?? [], subscriptions: subscriptions ?? [], gold: gold ?? [], thndr: thndr ?? [] };
  type Snapshot = typeof now;
  const latest = useRef(now);
  latest.current = now;
  const putBack = async (parts: readonly Part[], snap: Partial<Snapshot>) => {
    const put: Record<Part, () => unknown> = {
      bucketList: () => setBucketList(snap.bucketList as Snapshot['bucketList']),
      debts: () => setDebts(snap.debts as Snapshot['debts']), subscriptions: () => setSubscriptions(snap.subscriptions as Snapshot['subscriptions']),
      gold: () => setGold(snap.gold as Snapshot['gold']), thndr: () => setThndr(snap.thndr as Snapshot['thndr']),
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
  const dismissSms = (item: PendingSms) => {
    inbox.drop(item);
    pushUndo({ label: tr('Dismissed a message'), undo: valueStep((waiting: boolean) => (waiting ? inbox.put : inbox.drop)(item), false, true) });
  };

  /** A removed bucket's money was in a bank all along: it leaves the buckets and is free again. Only its own key moves. */
  const dropBucketU = async (id: string) => {
    const list = latest.current.bucketList;
    const held = buckets[id] ?? 0;
    const kept = removeBucket(list, buckets, id).list;
    const set = (there: boolean) => Promise.all([
      setBucketList(there ? list : kept),
      setBuckets((current) => (there ? { ...current, [id]: held } : removeBucket(list, current, id).buckets)),
    ]);
    pushUndo({ label: tr('Removed a bucket'), undo: valueStep(set, true, false) });
    await set(false);
  };

  const saveDebtU = undoable(tr('Debt change'), ['debts'], (debt: Debt) => setDebts(upsertById(debts ?? [], debt)));
  const setDebtsU = undoable(tr('Debt change'), ['debts'], setDebts);
  const setSubscriptionsU = undoable(tr('Payit change'), ['subscriptions'], setSubscriptions);
  const setGoldU = undoable(tr('Gold change'), ['gold'], setGold);
  /** Thndr's share of the Future fund was changed by hand: a new reading carries the new value. */
  const saveThndrU = undoable(tr('Thndr change'), ['thndr'], (value: number) =>
    setThndr((prev) => [...(prev || []), { id: crypto.randomUUID(), value, timestamp: new Date().toISOString() }]));
  const saveBucketU = undoable(tr('Bucket change'), ['bucketList'], (bucket: BucketInfo) => setBucketList(saveBucket(bucketList, bucket)));

  return { handleMoveU, dismissSms, assignU, saveDebtU, setDebtsU, setSubscriptionsU, setGoldU, removeLogU, saveThndrU, saveBucketU, dropBucketU };
}
