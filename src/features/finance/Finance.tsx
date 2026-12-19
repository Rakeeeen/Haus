import React, { useEffect, useState } from 'react';
import { NAME } from '@/constants/brand';
import { PageHeader } from '@/ui/PageHeader';
import { Tabs } from '@/ui/Tabs';
import { useFinance } from '@/features/finance/useFinance';
import { useFinanceUndo } from '@/features/finance/useFinanceUndo';
import { useGoldPrices } from '@/data/useGoldPrices';
import { useSmsInbox } from '@/data/useSmsInbox';
import { freeMoneyOf } from '@/domain/finance/split';
import { pendingDraft, previewSms } from '@/domain/finance/smsInbox';
import { currentThndrValue } from '@/domain/finance/thndr';
import { MONTHLY_SALARY_EGP } from '@/domain/finance/defaults';
import type { Debt } from '@/domain/finance/types';
import type { BucketInfo } from '@/domain/finance/buckets';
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
  const { banks, buckets, bucketList, splitTemplate, salary, setSalary, gold, thndr, thndrFlows, subscriptions, debts, logs } = finance;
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

  const free = freeMoneyOf(banks, buckets);

  const thndrEntries = thndr ?? [];
  const thndrMoves = thndrFlows ?? [];
  const { handleMoveU, dismissSms, handleSplitU, saveDebtU, setDebtsU, setSubscriptionsU, setGoldU, removeLogU, saveThndrU, saveBucketU, dropBucketU } =
    useFinanceUndo(finance, inbox);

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
