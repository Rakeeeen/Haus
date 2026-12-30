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
import { BucketModal } from '@/features/finance/components/BucketModal';
import { OverviewTab, type FinanceTab } from '@/features/finance/components/OverviewTab';
import { GoldTab } from '@/features/finance/components/GoldTab';
import { ThndrHeldModal } from '@/features/finance/components/ThndrHeldModal';
import { SubscriptionsTab } from '@/features/finance/components/SubscriptionsTab';
import { DebtModal, DebtsTab } from '@/features/finance/components/DebtsTab';
import { LogsTab } from '@/features/finance/components/LogsTab';
import { SmsTab } from '@/features/finance/components/SmsTab';
import { MoneyMoveModal } from '@/features/finance/components/MoneyMoveModal';
import { AssignModal } from '@/features/finance/components/AssignModal';
import { PrivacyToggle } from '@/features/finance/components/PrivacyToggle';
import { MoneyLocked } from '@/features/finance/components/MoneyLocked';
import { useMoneyLock } from '@/data/moneyLock';
import { lockState } from '@/domain/moneyLock';
import { tr } from '@/lib/i18n';
import { useFinanceSheets } from '@/features/finance/useFinanceSheets';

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
  const { banks, buckets, bucketList, salary, setSalary, gold, thndr, subscriptions, debts, logs } = finance;
  const inbox = useSmsInbox();

  const [tab, setTab] = useState<FinanceTab>('overview');
  const [privacyMode, setPrivacyMode] = useState(true);
  const sheets = useFinanceSheets();
  // Refreshed at Fajr and Maghrib by `GoldPriceRefresher`; this only reads them.
  const goldPrices = useGoldPrices();

  useEffect(() => { document.title = `${NAME} — ${tr('Finance')}`; }, []);

  const free = freeMoneyOf(banks, buckets);
  // Shut only on the server's own word: a copy of the lock kept here may be old, and offline the copy of the money serves.
  const { lock, checked } = useMoneyLock();
  const locked = checked && lockState(lock) === 'locked';

  const thndrEntries = thndr ?? [];
  const { handleMoveU, dismissSms, assignU, saveDebtU, setDebtsU, setSubscriptionsU, setGoldU, removeLogU, saveThndrU, saveBucketU, dropBucketU } =
    useFinanceUndo(finance, inbox);

  return (
    <div className="min-h-screen flex flex-col text-ink py-6 md:py-12 px-6 md:px-12 lg:px-20 font-sans-main transition-colors duration-300">

      <PageHeader
        crumbs={[{ label: tr('Home'), to: 'home' }, { label: tr('Finance') }]}
        title={tr('Finances')}
        navigate={navigate}
        trailing={!locked && <PrivacyToggle privateMode={privacyMode} onToggle={() => setPrivacyMode((p) => !p)} />}
        aside={!locked && <Tabs layoutId="financeTab" ruled value={tab} onChange={setTab} options={TAB_OPTIONS.map((o) => (o.value === 'sms' ? { ...o, badge: inbox.items.length } : o))} className="md:mb-1" />}
        className="max-w-page mb-6"
      />

      {/* Shut, the lock stands in the middle of the page. */}
      <div className={`w-full max-w-page mx-auto ${locked ? 'flex-1 flex flex-col justify-center' : ''}`}>
        {locked && <MoneyLocked lock={lock} />}
        {!locked && tab === 'overview' && (
          <OverviewTab
            banks={banks}
            buckets={buckets}
            bucketList={bucketList}
            onEditBucket={sheets.openBucket}
            gold={gold ?? []}
            goldPrices={goldPrices}
            thndrValue={currentThndrValue(thndrEntries)}
            subscriptions={subscriptions ?? []}
            debts={debts ?? []}
            privacyMode={privacyMode}
            free={free}
            onMove={sheets.openMove}
            onAssign={sheets.openAssign}
            onOpenTab={setTab}
            onEditThndr={sheets.openThndr}
          />
        )}
        {!locked && tab === 'sms' && (
          <SmsTab
            previews={inbox.items.map((item) => previewSms(item, banks, logs ?? []))}
            banks={banks}
            buckets={buckets}
            bucketList={bucketList}
            privacyMode={privacyMode}
            onConfirm={(item, move) => handleMoveU(move, item)}
            onEdit={(item, sms, bucket) => sheets.openMove({ ...pendingDraft(item, sms), ...(bucket ? { bucket } : {}) })}
            onDismiss={dismissSms}
          />
        )}
        {!locked && tab === 'gold' && (
          <GoldTab gold={gold ?? []} setGold={setGoldU} prices={goldPrices} privacyMode={privacyMode} />
        )}
        {!locked && tab === 'subscriptions' && (
          <SubscriptionsTab
            subscriptions={subscriptions ?? []} setSubscriptions={setSubscriptionsU}
            salary={salary ?? MONTHLY_SALARY_EGP} setSalary={setSalary} privacyMode={privacyMode}
          />
        )}
        {!locked && tab === 'debts' && (
          <DebtsTab
            debts={debts ?? []}
            setDebts={setDebtsU}
            privacyMode={privacyMode}
            onEdit={sheets.editDebt}
            onAdd={sheets.addDebt}
          />
        )}
        {!locked && tab === 'logs' && <LogsTab logs={logs ?? []} removeLog={removeLogU} />}
      </div>

      <DebtModal
        isOpen={sheets.debt.open}
        onClose={sheets.closeDebt}
        initial={sheets.debt.debt}
        defaultType={sheets.debt.type}
        onSave={saveDebtU}
      />

      <AssignModal
        isOpen={sheets.assign}
        onClose={sheets.closeAssign}
        buckets={buckets}
        bucketList={bucketList}
        free={free}
        onConfirm={assignU}
      />

      <BucketModal
        isOpen={sheets.bucket.open}
        onClose={sheets.closeBucket}
        bucket={sheets.bucket.bucket}
        list={bucketList}
        balance={sheets.bucket.bucket ? buckets[sheets.bucket.bucket.id] || 0 : 0}
        onSave={saveBucketU}
        onRemove={dropBucketU}
      />

      <ThndrHeldModal
        isOpen={sheets.thndrOpen}
        onClose={sheets.closeThndr}
        current={currentThndrValue(thndrEntries)}
        onConfirm={saveThndrU}
      />

      <MoneyMoveModal
        isOpen={sheets.move.open}
        onClose={sheets.closeMove}
        initial={sheets.move.draft}
        banks={banks}
        buckets={buckets}
        bucketList={bucketList}
        onConfirm={(move, bucketMatch) => handleMoveU(move, move ? inbox.items.find((item) => item.id === sheets.move.draft.smsId) : undefined, bucketMatch)}
      />
    </div>
  );
};
