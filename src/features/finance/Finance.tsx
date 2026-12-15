import React, { useEffect, useRef, useState } from 'react';
import { NAME } from '@/constants/brand';
import { PageHeader } from '@/ui/PageHeader';
import { Tabs } from '@/ui/Tabs';
import { useFinance } from '@/features/finance/useFinance';
import { useGoldPrices } from '@/data/useGoldPrices';
import { useSmsInbox } from '@/data/useSmsInbox';
import { smsKey } from '@/domain/finance/bankSms';
import { upsertById } from '@/domain/finance/collections';
import { applyMove, totalOf, urgentDebtFor, type MoneyMove } from '@/domain/finance/moves';
import {
  BUCKET_ORDER, applyAssignment, applyIncome, freeMoneyOf, remainderOf, repayUrgent, toPercentages, type BucketMatch,
} from '@/domain/finance/split';
import { pendingDraft, previewSms, smsMove } from '@/domain/finance/smsInbox';
import { currentThndrValue } from '@/domain/finance/thndr';
import type { Debt, PendingSms } from '@/domain/finance/types';
import { BANK_LABELS, BUCKET_META } from '@/features/finance/components/visuals';
import { OverviewTab, type FinanceTab } from '@/features/finance/components/OverviewTab';
import { GoldTab } from '@/features/finance/components/GoldTab';
import { ThndrHeldModal } from '@/features/finance/components/ThndrHeldModal';
import { SubscriptionsTab } from '@/features/finance/components/SubscriptionsTab';
import { DebtModal, DebtsTab } from '@/features/finance/components/DebtsTab';
import { LogsTab } from '@/features/finance/components/LogsTab';
import { SmsTab } from '@/features/finance/components/SmsTab';
import { MoneyMoveModal } from '@/features/finance/components/MoneyMoveModal';
import type { MoveDraft } from '@/features/finance/components/useMoveForm';
import { SplitModal, type SplitResult } from '@/features/finance/components/SplitModal';
import { PrivacyToggle } from '@/features/finance/components/PrivacyToggle';
import { pushUndo, valueStep, type Step } from '@/lib/undoStack';
import { tr } from '@/lib/i18n';

interface FinanceProps {
  navigate: (to: string) => void;
}

// 'subscriptions' is shown as "Payit": the tab id stayed, only the word changed.
const TAB_LABELS: Record<FinanceTab, string> = { overview: tr('Overview'), sms: tr('SMS'), gold: tr('Gold'), subscriptions: tr('Payit'), debts: tr('Debts'), logs: tr('Logs') };
// SMS sits second, so its count of waiting messages is in sight on a phone without scrolling the tabs.
const TAB_OPTIONS = (['overview', 'sms', 'gold', 'subscriptions', 'debts', 'logs'] as const)
  .map((value) => ({ value, label: TAB_LABELS[value] }));

export const Finance: React.FC<FinanceProps> = ({ navigate }) => {
  const {
    banks, setBanks, buckets, setBuckets,
    splitTemplate, setSplitTemplate,
    gold, setGold,
    thndr, setThndr,
    thndrFlows,
    subscriptions, setSubscriptions,
    debts, setDebts,
    updateBankBalance, updateBucketBalance,
    logs, setLogs, addLog, removeLog,
  } = useFinance();
  const inbox = useSmsInbox();

  const [tab, setTab] = useState<FinanceTab>('overview');
  const [privacyMode, setPrivacyMode] = useState(true);
  const [moveModal, setMoveModal] = useState<{ open: boolean; draft: MoveDraft }>({ open: false, draft: { type: 'deposit', bank: null } });
  const [splitModal, setSplitModal] = useState<{ open: boolean; mode: 'income' | 'assign' }>({ open: false, mode: 'income' });
  const [thndrOpen, setThndrOpen] = useState(false);
  const [debtModal, setDebtModal] = useState<{ open: boolean; debt: Debt | null; type: Debt['type'] }>({ open: false, debt: null, type: 'owed_to_me' });
  // Refreshed at Fajr and Maghrib by `GoldPriceRefresher`; this only reads them.
  const goldPrices = useGoldPrices();

  useEffect(() => { document.title = `${NAME} — ${tr('Finance')}`; }, []);

  const openMove = (draft: MoveDraft) => setMoveModal({ open: true, draft });

  const saveDebt = (debt: Debt) => setDebts(upsertById(debts ?? [], debt));

  /** A bucket set by hand (Match): logged like an assignment, since no bank moves. */
  const setBucketTo = async ({ bucket, value, delta }: BucketMatch) => {
    await updateBucketBalance(bucket, value);
    await addLog({ type: 'assign', amount: delta, bank: '', bucket: BUCKET_META[bucket].en, mode: 'reconcile' });
  };

  /** `from` is the bank message the move was read from: it is marked in the log and leaves the list. */
  const handleMove = async (move: MoneyMove | null, from?: PendingSms, bucketMatch?: BucketMatch | null) => {
    if (bucketMatch) await setBucketTo(bucketMatch);
    if (!move) return;
    const next = applyMove(banks, buckets, move);
    await Promise.all([
      updateBankBalance(move.bank, next.banks[move.bank]),
      move.bucket ? updateBucketBalance(move.bucket, next.buckets[move.bucket]) : Promise.resolve(),
    ]);
    await addLog({
      type: move.type,
      amount: totalOf(move),
      ...(move.fee ? { fee: move.fee } : {}),
      bank: BANK_LABELS[move.bank],
      ...(move.bucket ? { bucket: BUCKET_META[move.bucket].en } : {}),
      mode: move.mode ?? 'manual',
      ...(move.category ? { category: move.category } : {}),
      ...(from ? { sms: smsKey(from.text) } : {}),
    });
    if (from) inbox.drop(from);
    const debt = urgentDebtFor(move, crypto.randomUUID());
    if (debt) await setDebts((prev) => [...(prev || []), debt]);
  };

  /** Thndr's share of the Future fund was changed by hand: a new reading carries the new value. */
  const saveThndr = (value: number) =>
    setThndr((prev) => [...(prev || []), { id: crypto.randomUUID(), value, timestamp: new Date().toISOString() }]);

  const free = freeMoneyOf(banks, buckets);

  /** Moves free money into buckets, or takes it back out of them — the bank itself doesn't change. */
  const assignToBuckets = async (result: Extract<SplitResult, { kind: 'assign' }>) => {
    await setBuckets(applyAssignment(buckets, result.allocations, result.direction));
    for (const key of BUCKET_ORDER) {
      const amount = result.allocations[key];
      if (amount) await addLog({ type: 'assign', amount: amount * result.direction, bank: '', bucket: BUCKET_META[key].en, mode: 'manual' });
    }
  };

  /** An income lands in a bank and is divided across buckets; what isn't given to one stays free. */
  const receiveIncome = async (result: Extract<SplitResult, { kind: 'income' }>) => {
    const next = applyIncome(banks, buckets, result);
    await Promise.all([updateBankBalance(result.bank, next.banks[result.bank]), setBuckets(next.buckets)]);

    const bank = BANK_LABELS[result.bank];
    for (const key of BUCKET_ORDER) {
      const amount = result.allocations[key];
      if (amount) await addLog({ type: 'deposit', amount, bank, bucket: BUCKET_META[key].en, mode: 'split' });
    }
    const unsplit = remainderOf(result.amount, result.allocations);
    if (unsplit > 0) await addLog({ type: 'deposit', amount: unsplit, bank, mode: 'split' });

    const toTawarru = result.allocations.tawarr2;
    if (result.repayUrgent && toTawarru) await setDebts((prev) => repayUrgent(prev || [], toTawarru).debts);
    await setSplitTemplate(toPercentages(result.allocations, result.amount));
  };

  const handleSplit = (result: SplitResult) => (result.kind === 'income' ? receiveIncome(result) : assignToBuckets(result));

  const thndrEntries = thndr ?? [];
  const thndrMoves = thndrFlows ?? [];

  // ⌘Z for money: each change a person makes remembers how the parts it touches were just before. Undoing puts them back and hands
  // back the step that puts back what was there a moment ago — so ⌘⇧Z does the change again.
  type Part = 'banks' | 'buckets' | 'logs' | 'debts' | 'subscriptions' | 'gold' | 'split' | 'thndr';
  const now = { banks, buckets, logs: logs ?? [], debts: debts ?? [], subscriptions: subscriptions ?? [], gold: gold ?? [], split: splitTemplate ?? {}, thndr: thndrEntries };
  type Snapshot = typeof now;
  const latest = useRef(now);
  latest.current = now;
  const putBack = async (parts: readonly Part[], snap: Partial<Snapshot>) => {
    const put: Record<Part, () => unknown> = {
      banks: () => setBanks(snap.banks as Snapshot['banks']), buckets: () => setBuckets(snap.buckets as Snapshot['buckets']), logs: () => setLogs(snap.logs as Snapshot['logs']),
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
  const handleSplitU = undoable(tr('Split'), ['banks', 'buckets', 'logs', 'debts', 'split'], handleSplit);
  const saveDebtU = undoable(tr('Debt change'), ['debts'], saveDebt);
  const setDebtsU = undoable(tr('Debt change'), ['debts'], setDebts);
  const setSubscriptionsU = undoable(tr('Payit change'), ['subscriptions'], setSubscriptions);
  const setGoldU = undoable(tr('Gold change'), ['gold'], setGold);
  const removeLogU = undoable(tr('Removed a log'), ['logs'], removeLog);
  const saveThndrU = undoable(tr('Thndr change'), ['thndr'], saveThndr);

  return (
    <div className="min-h-screen text-ink py-6 md:py-12 px-6 md:px-12 lg:px-20 font-sans-main transition-colors duration-300">

      <PageHeader
        crumbs={[{ label: tr('Home'), to: 'home' }, { label: tr('Finance') }]}
        title={tr('Finances')}
        navigate={navigate}
        trailing={<PrivacyToggle privateMode={privacyMode} onToggle={() => setPrivacyMode((p) => !p)} />}
        aside={<Tabs layoutId="financeTab" ruled value={tab} onChange={setTab} options={TAB_OPTIONS.map((o) => (o.value === 'sms' ? { ...o, badge: inbox.items.length } : o))} className="md:mb-1" />}
        className="max-w-[1400px] mb-10 md:mb-12"
      />

      <div className="w-full max-w-[1400px] mx-auto">
        {tab === 'overview' && (
          <OverviewTab
            banks={banks}
            buckets={buckets}
            gold={gold ?? []}
            goldPrices={goldPrices}
            thndrValue={currentThndrValue(thndrEntries, thndrMoves)}
            subscriptions={subscriptions ?? []}
            debts={debts ?? []}
            privacyMode={privacyMode}
            free={free}
            onMove={openMove}
            onSplit={(mode) => setSplitModal({ open: true, mode })}
            onOpenTab={setTab}
            onEditThndr={() => setThndrOpen(true)}
          />
        )}
        {tab === 'sms' && (
          <SmsTab
            previews={inbox.items.map((item) => previewSms(item, banks, logs ?? []))}
            privacyMode={privacyMode}
            onConfirm={(item, sms) => handleMoveU(smsMove(sms), item)}
            onEdit={(item, sms) => openMove(pendingDraft(item, sms))}
            onDismiss={dismissSms}
          />
        )}
        {tab === 'gold' && (
          <GoldTab gold={gold ?? []} setGold={setGoldU} prices={goldPrices} privacyMode={privacyMode} />
        )}
        {tab === 'subscriptions' && (
          <SubscriptionsTab subscriptions={subscriptions ?? []} setSubscriptions={setSubscriptionsU} privacyMode={privacyMode} />
        )}
        {tab === 'debts' && (
          <DebtsTab
            debts={debts ?? []}
            setDebts={setDebtsU}
            privacyMode={privacyMode}
            onEdit={(debt) => setDebtModal({ open: true, debt, type: debt.type })}
            onAdd={(type) => setDebtModal({ open: true, debt: null, type })}
          />
        )}
        {tab === 'logs' && <LogsTab logs={logs ?? []} removeLog={removeLogU} />}
      </div>

      <DebtModal
        isOpen={debtModal.open}
        onClose={() => setDebtModal((m) => ({ ...m, open: false }))}
        initial={debtModal.debt}
        defaultType={debtModal.type}
        onSave={saveDebtU}
      />

      <SplitModal
        isOpen={splitModal.open}
        onClose={() => setSplitModal((m) => ({ ...m, open: false }))}
        mode={splitModal.mode}
        buckets={buckets}
        free={free}
        template={splitTemplate ?? {}}
        debts={debts ?? []}
        onConfirm={handleSplitU}
      />

      <ThndrHeldModal
        isOpen={thndrOpen}
        onClose={() => setThndrOpen(false)}
        current={currentThndrValue(thndrEntries, thndrMoves)}
        onConfirm={saveThndrU}
      />

      <MoneyMoveModal
        isOpen={moveModal.open}
        onClose={() => setMoveModal((m) => ({ ...m, open: false }))}
        initial={moveModal.draft}
        banks={banks}
        buckets={buckets}
        onConfirm={(move, bucketMatch) => handleMoveU(move, move ? inbox.items.find((item) => item.id === moveModal.draft.smsId) : undefined, bucketMatch)}
      />
    </div>
  );
};
