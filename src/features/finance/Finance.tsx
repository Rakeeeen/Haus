import React, { useEffect, useRef, useState } from 'react';
import { NAME } from '@/constants/brand';
import { PageHeader } from '@/ui/PageHeader';
import { Tabs } from '@/ui/Tabs';
import { useFinance } from '@/features/finance/useFinance';
import { useMoneyActions } from '@/features/finance/useMoneyActions';
import { useGoldPrices } from '@/data/useGoldPrices';
import { useSmsInbox } from '@/data/useSmsInbox';
import type { MoneyMove } from '@/domain/finance/moves';
import { freeMoneyOf, type BucketMatch } from '@/domain/finance/split';
import { pendingDraft, previewSms } from '@/domain/finance/smsInbox';
import { currentThndrValue } from '@/domain/finance/thndr';
import { MONTHLY_SALARY_EGP } from '@/domain/finance/defaults';
import type { Debt, PendingSms } from '@/domain/finance/types';
import { saveBucket, type BucketInfo } from '@/domain/finance/buckets';
import { BucketModal } from '@/features/finance/components/BucketModal';
import { OverviewTab, type FinanceTab } from '@/features/finance/components/OverviewTab';
import { GoldTab } from '@/features/finance/components/GoldTab';
import { ThndrHeldModal } from '@/features/finance/components/ThndrHeldModal';
import { SubscriptionsTab } from '@/features/finance/components/SubscriptionsTab';
import { DebtModal, DebtsTab } from '@/features/finance/components/DebtsTab';
import { LogsTab } from '@/features/finance/components/LogsTab';
import { SmsTab } from '@/features/finance/components/SmsTab';
import { MoneyMoveModal } from '@/features/finance/components/MoneyMoveModal';
import type { MoveDraft } from '@/features/finance/components/useMoveForm';
import { SplitModal } from '@/features/finance/components/SplitModal';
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
  const finance = useFinance();
  const {
    banks, setBanks, buckets, setBuckets, bucketList, setBucketList,
    splitTemplate, setSplitTemplate,
    salary, setSalary,
    gold, setGold,
    thndr, setThndr,
    thndrFlows,
    subscriptions, setSubscriptions,
    debts, setDebts,
    logs, setLogs, removeLog,
  } = finance;
  const inbox = useSmsInbox();

  const [tab, setTab] = useState<FinanceTab>('overview');
  const [privacyMode, setPrivacyMode] = useState(true);
  const [moveModal, setMoveModal] = useState<{ open: boolean; draft: MoveDraft }>({ open: false, draft: { type: 'deposit', bank: null } });
  const [splitModal, setSplitModal] = useState<{ open: boolean; mode: 'income' | 'assign' }>({ open: false, mode: 'income' });
  const [thndrOpen, setThndrOpen] = useState(false);
  const [bucketModal, setBucketModal] = useState<{ open: boolean; bucket: BucketInfo | null }>({ open: false, bucket: null });
  const [debtModal, setDebtModal] = useState<{ open: boolean; debt: Debt | null; type: Debt['type'] }>({ open: false, debt: null, type: 'owed_to_me' });
  // Refreshed at Fajr and Maghrib by `GoldPriceRefresher`; this only reads them.
  const goldPrices = useGoldPrices();

  useEffect(() => { document.title = `${NAME} — ${tr('Finance')}`; }, []);

  const openMove = (draft: MoveDraft) => setMoveModal({ open: true, draft });

  const { saveDebt, dropBucket, handleMove, saveThndr, handleSplit } = useMoneyActions(finance, inbox);
  const free = freeMoneyOf(banks, buckets);

  const thndrEntries = thndr ?? [];
  const thndrMoves = thndrFlows ?? [];

  // ⌘Z for money: each change a person makes remembers how the parts it touches were just before. Undoing puts them back and hands
  // back the step that puts back what was there a moment ago — so ⌘⇧Z does the change again.
  type Part = 'banks' | 'buckets' | 'bucketList' | 'logs' | 'debts' | 'subscriptions' | 'gold' | 'split' | 'thndr';
  const now = { banks, buckets, bucketList, logs: logs ?? [], debts: debts ?? [], subscriptions: subscriptions ?? [], gold: gold ?? [], split: splitTemplate ?? {}, thndr: thndrEntries };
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

  return (
    <div className="min-h-screen text-ink py-6 md:py-12 px-6 md:px-12 lg:px-20 font-sans-main transition-colors duration-300">

      <PageHeader
        crumbs={[{ label: tr('Home'), to: 'home' }, { label: tr('Finance') }]}
        title={tr('Finances')}
        navigate={navigate}
        trailing={<PrivacyToggle privateMode={privacyMode} onToggle={() => setPrivacyMode((p) => !p)} />}
        aside={<Tabs layoutId="financeTab" ruled value={tab} onChange={setTab} options={TAB_OPTIONS.map((o) => (o.value === 'sms' ? { ...o, badge: inbox.items.length } : o))} className="md:mb-1" />}
        className="max-w-page mb-10 md:mb-12"
      />

      <div className="w-full max-w-page mx-auto">
        {tab === 'overview' && (
          <OverviewTab
            banks={banks}
            buckets={buckets}
            bucketList={bucketList}
            onEditBucket={(bucket) => setBucketModal({ open: true, bucket })}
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
            banks={banks}
            buckets={buckets}
            bucketList={bucketList}
            privacyMode={privacyMode}
            onConfirm={(item, move) => handleMoveU(move, item)}
            onEdit={(item, sms, bucket) => openMove({ ...pendingDraft(item, sms), ...(bucket ? { bucket } : {}) })}
            onDismiss={dismissSms}
          />
        )}
        {tab === 'gold' && (
          <GoldTab gold={gold ?? []} setGold={setGoldU} prices={goldPrices} privacyMode={privacyMode} />
        )}
        {tab === 'subscriptions' && (
          <SubscriptionsTab
            subscriptions={subscriptions ?? []} setSubscriptions={setSubscriptionsU}
            salary={salary ?? MONTHLY_SALARY_EGP} setSalary={setSalary} privacyMode={privacyMode}
          />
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
        bucketList={bucketList}
        free={free}
        template={splitTemplate ?? {}}
        debts={debts ?? []}
        onConfirm={handleSplitU}
      />

      <BucketModal
        isOpen={bucketModal.open}
        onClose={() => setBucketModal((m) => ({ ...m, open: false }))}
        bucket={bucketModal.bucket}
        list={bucketList}
        balance={bucketModal.bucket ? buckets[bucketModal.bucket.id] || 0 : 0}
        onSave={saveBucketU}
        onRemove={dropBucketU}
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
        bucketList={bucketList}
        onConfirm={(move, bucketMatch) => handleMoveU(move, move ? inbox.items.find((item) => item.id === moveModal.draft.smsId) : undefined, bucketMatch)}
      />
    </div>
  );
};
