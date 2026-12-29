import { smsKey } from '@/domain/finance/bankSms';
import { bucketName } from '@/domain/finance/buckets';
import { assignChange, moveChange, type MoneyChange, type Names } from '@/domain/finance/change';
import type { MoneyMove } from '@/domain/finance/moves';
import type { BucketMatch } from '@/domain/finance/split';
import type { PendingSms } from '@/domain/finance/types';
import { writeMoney } from '@/data/moneyWrite';
import type { useSmsInbox } from '@/data/useSmsInbox';
import type { useFinance } from '@/features/finance/useFinance';
import { BANK_LABELS } from '@/domain/finance/banks';
import type { AssignResult } from '@/features/finance/components/AssignModal';
import { pushUndo, type Step } from '@/lib/undoStack';
import { tr } from '@/lib/i18n';

/**
 * What the Finance page does to the money — a move, an assignment, a line taken out of the log. Each is one change,
 * written whole, and ⌘Z takes back exactly that change (⌘⇧Z does it again), whatever else happened meanwhile.
 */
export function useMoneyActions(finance: ReturnType<typeof useFinance>, inbox: ReturnType<typeof useSmsInbox>) {
  const { bucketList, logs } = finance;

  /** A bucket's name as the log keeps it: as shown now, so a line still reads after the bucket is renamed or removed. */
  const loggedName = (id: string) => {
    const bucket = bucketList.find((b) => b.id === id);
    return bucket ? bucketName(bucket) : id;
  };
  const names: Names = { bank: (id) => BANK_LABELS[id], bucket: loggedName, id: () => crypto.randomUUID() };

  // A change recorded from a bank message takes the message off the list with it, and puts it back when undone.
  const write = (change: MoneyChange, direction: 1 | -1, from?: PendingSms) =>
    writeMoney(change, direction, from && ((batch) => (direction > 0 ? inbox.drop : inbox.put)(from, batch)));
  const step = (change: MoneyChange, direction: 1 | -1, from?: PendingSms): Step => () => {
    write(change, direction, from);
    return step(change, direction > 0 ? -1 : 1, from);
  };
  const record = (label: string, change: MoneyChange) => {
    write(change, 1);
    pushUndo({ label, undo: step(change, -1) });
  };

  /** `from` is the bank message the move was read from: it is marked in the log and leaves the list. */
  const handleMoveU = async (move: MoneyMove | null, from?: PendingSms, bucketMatch: BucketMatch | null = null) => {
    if (!move && !bucketMatch) return;
    const message = move ? from : undefined;
    const change = moveChange(move, bucketMatch, names, new Date(), message && smsKey(message.text));
    write(change, 1, message);
    pushUndo({ label: tr('Money move'), undo: step(change, -1, message) });
  };

  /** Moves free money into buckets, or takes it back out of them — the bank itself doesn't change. */
  const assignU = async (result: AssignResult) => record(tr('Assigned money'), assignChange(result.allocations, result.direction, names));

  const removeLogU = async (id: string) => {
    const log = logs.find((l) => l.id === id);
    if (!log) return;
    const line: MoneyChange = { banks: {}, buckets: {}, logs: [log], debts: [] };
    write(line, -1);
    pushUndo({ label: tr('Removed a log'), undo: step(line, 1) });
  };

  return { handleMoveU, assignU, removeLogU };
}
