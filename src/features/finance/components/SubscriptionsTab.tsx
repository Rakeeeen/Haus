import { arabicCount, MONTH } from '@/domain/arabicCount';
import { toLatinDigits } from '@/domain/digits';
import React, { useEffect, useState } from 'react';
import { FilterSelect } from '@/ui/FilterSelect';
import { AppModal } from '@/ui/AppModal';
import { to12Hour } from '@/domain/clock';
import { TimePicker } from '@/ui/TimePicker';
import { evalAmount, formatEGP } from '@/domain/finance/money';
import { removeById, upsertById } from '@/domain/finance/collections';
import { SalaryModal } from '@/features/finance/components/SalaryModal';
import { shareAfterSubscriptions, subMatchesFilter, type SubFilter } from '@/domain/finance/subscriptions';
import { countdownLabel, upcomingRenewals } from '@/domain/finance/insights';
import type { FinanceBanks, Subscription } from '@/domain/finance/types';
import { BANK_KEYS, BANK_LABELS, MaskedValue } from '@/features/finance/components/visuals';
import { ChoiceGrid, Field, ModalForm, SumInput, TextInput } from '@/features/finance/components/forms';
import { EmptyState, RowActions } from '@/features/finance/components/lists';
import { ActionButton } from '@/features/finance/components/ActionButton';
import { captionLabel } from '@/features/finance/components/labels';
import { tr, trStored, byLang } from '@/lib/i18n';

type BankKey = keyof FinanceBanks;
const bankKeyOf = (name: string): BankKey => BANK_KEYS.find((k) => BANK_LABELS[k] === name) ?? 'cib';

const SUB_FILTERS: Array<{ value: SubFilter; label: string }> = [
  { value: 'day', label: tr('Due today') },
  { value: 'month', label: tr('Monthly') },
  { value: 'year', label: tr('Yearly') },
];

const CYCLES = [1, 3, 12] as const;
const MONTHS = [tr('Jan'), tr('Feb'), tr('Mar'), tr('Apr'), tr('May'), tr('Jun'), tr('Jul'), tr('Aug'), tr('Sep'), tr('Oct'), tr('Nov'), tr('Dec')] as const;
const pad2 = (n: number) => String(n).padStart(2, '0');
const cycleName = (interval: number) => (interval === 1 ? tr('Monthly') : interval === 12 ? tr('Yearly') : byLang(`Every ${interval} months`, `كل ${arabicCount(interval, MONTH)}`));

const SubscriptionModal: React.FC<{ isOpen: boolean; onClose: () => void; initial: Subscription | null; onSave: (sub: Subscription) => void }> = ({ isOpen, onClose, initial, onSave }) => {
  const [name, setName] = useState('');
  const [cost, setCost] = useState('');
  const [day, setDay] = useState('');
  const [time, setTime] = useState('09:00');
  const [bank, setBank] = useState<BankKey>('cib');
  const [cycle, setCycle] = useState(1);
  /** The month (0–11) a plan that bills every few months renews in — what its cycle is counted from. */
  const [month, setMonth] = useState(new Date().getMonth());

  useEffect(() => {
    if (!isOpen) return;
    setName(initial?.name ?? '');
    setCost(initial ? String(initial.cost) : '');
    setDay(initial ? String(initial.renewalDay) : '');
    setTime(initial?.reminderTime || '09:00');
    setBank(initial ? bankKeyOf(initial.bank) : 'cib');
    setCycle(initial?.intervalMonths ?? 1);
    setMonth(initial?.startDate ? Number(initial.startDate.split('-')[1]) - 1 : new Date().getMonth());
  }, [isOpen, initial]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !cost || !day) return;
    onSave({
      ...initial,
      id: initial?.id ?? `${Date.now()}`,
      name: name.trim(),
      cost: evalAmount(cost),
      renewalDay: parseInt(day),
      reminderTime: time || '09:00',
      bank: BANK_LABELS[bank],
      intervalMonths: cycle,
      // A plan billed every few months counts from the month it renews in, which the form asks for; a monthly one has no month to keep.
      startDate: cycle > 1
        ? `${new Date().getFullYear()}-${pad2(month + 1)}-${pad2(Math.min(31, Math.max(1, parseInt(day) || 1)))}`
        : initial?.startDate ?? new Date().toISOString().slice(0, 10),
    });
    onClose();
  };

  return (
    <AppModal isOpen={isOpen} onClose={onClose} title={initial ? tr('Edit Payit') : tr('Add Payit')} raw maxWidth="max-w-sm">
      <ModalForm onSubmit={submit} scrollable submitLabel={initial ? tr('Save Changes') : tr('Add Payit')}>
        <Field label={tr('Name')}>
          <TextInput type="text" placeholder={tr('e.g. Netflix, Spotify')} value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
        </Field>
        <Field label={tr('Cost — EGP')}>
          <SumInput look="amount" placeholder={tr('e.g. {n}', { n: 250 })} value={cost} onChange={(e) => setCost(e.target.value)} required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={tr('Renewal day')}>
            <TextInput inputMode="numeric" placeholder={tr('e.g. {n}', { n: 15 })} value={day} onChange={(e) => setDay(toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 2))} required />
          </Field>
          <Field label={tr('Reminder time')}>
            <TimePicker value={time} onChange={setTime} ariaLabel={tr('Reminder time')} />
          </Field>
        </div>
        <Field label={tr('Billing cycle')}>
          <ChoiceGrid columns={3} options={CYCLES.map((iv) => ({ value: iv, label: iv === 1 ? tr('Monthly') : iv === 12 ? tr('Yearly') : byLang(`${iv} months`, arabicCount(iv, MONTH)) }))} value={cycle} onChange={setCycle} />
        </Field>
        {cycle > 1 && (
          <Field label={tr('Renews in')} hint={tr('The month it bills — every cycle is counted from it.')}>
            <ChoiceGrid columns={4} options={MONTHS.map((label, i) => ({ value: i, label }))} value={month} onChange={setMonth} />
          </Field>
        )}
        <Field label={tr('Payment account')}>
          <ChoiceGrid options={BANK_KEYS.map((k) => ({ value: k, label: trStored(BANK_LABELS[k]) }))} value={bank} onChange={setBank} />
        </Field>
      </ModalForm>
    </AppModal>
  );
};

export const SubscriptionsTab: React.FC<{
  subscriptions: Subscription[];
  /** Hamed's monthly salary, and how to change it (the share card opens SalaryModal). */
  salary: number;
  setSalary: (salary: number) => Promise<void> | void;
  setSubscriptions: (next: Subscription[]) => Promise<void>;
  privacyMode: boolean;
}> = ({ subscriptions, setSubscriptions, salary, setSalary, privacyMode }) => {
  const [salaryOpen, setSalaryOpen] = useState(false);
  // Land on "day" if anything renews today, otherwise "month".
  const [filter, setFilter] = useState<SubFilter>(() =>
    subscriptions.some((sub) => subMatchesFilter(sub, 'day')) ? 'day' : 'month',
  );
  const [modal, setModal] = useState<{ open: boolean; sub: Subscription | null }>({ open: false, sub: null });
  const now = new Date();

  const inWindow = subscriptions.filter((sub) => subMatchesFilter(sub, filter, now));
  const rows = upcomingRenewals(inWindow, now);
  const total = inWindow.reduce((s, sub) => s + sub.cost, 0);
  const totalLabel = filter === 'day' ? tr("Today's due") : filter === 'month' ? tr('Monthly') : tr('Yearly');
  const countLabel = filter === 'day'
    ? tr('{n} due today', { n: inWindow.length })
    : tr(filter === 'month' ? '{n} monthly of {all}' : '{n} yearly of {all}', { n: inWindow.length, all: subscriptions.length });

  const share = shareAfterSubscriptions(salary, subscriptions);

  const save = (sub: Subscription) => setSubscriptions(upsertById(subscriptions, sub));

  return (
    <div className="space-y-6">
      {subscriptions.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="card p-6 flex items-baseline justify-between">
            <div>
              <p className={`${captionLabel} mb-1`}>{totalLabel}</p>
              <p className="font-mono-main text-3xl font-black">
                <MaskedValue disabled={!privacyMode}>{formatEGP(total)}</MaskedValue>
              </p>
            </div>
            <p className="font-mono-main text-xs text-ink-mute">{countLabel}</p>
          </div>

          <div className="card p-6 flex items-baseline justify-between">
            <div>
              <p className={`${captionLabel} mb-1`}>{tr('Hamed\'s Share')}</p>
              <p className="font-mono-main text-3xl font-black" style={share < 0 ? { color: 'var(--rust)' } : undefined}>
                <MaskedValue disabled={!privacyMode}>{formatEGP(share)}</MaskedValue>
              </p>
            </div>
            <p className="font-mono-main text-xs text-ink-mute">
              <button
                type="button" onClick={() => setSalaryOpen(true)} data-tip={tr('Change the salary')}
                className="cursor-pointer hover:text-ink transition-colors"
              >
                {formatEGP(salary)}
              </button>{' '}
              {tr('− Payit / mo')}
            </p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <FilterSelect label={tr('Showing')} value={filter} onChange={setFilter} options={SUB_FILTERS} />
        <ActionButton onClick={() => setModal({ open: true, sub: null })}>{tr('Add')}</ActionButton>
      </div>

      {subscriptions.length === 0 ? (
        <EmptyState>{tr('No Payit added yet.')}</EmptyState>
      ) : rows.length === 0 ? (
        <EmptyState>{filter === 'day' ? tr('Nothing renews today.') : tr(filter === 'month' ? 'No monthly Payit.' : 'No yearly Payit.')}</EmptyState>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          {rows.map(({ sub, daysLeft, next }) => {
            const interval = sub.intervalMonths ?? 1;
            const soon = daysLeft <= 5;
            return (
              <div key={sub.id} className="card flex items-center justify-between group relative bg-paper-dark px-7 py-5">
                <RowActions onEdit={() => setModal({ open: true, sub })} onRemove={() => setSubscriptions(removeById(subscriptions, sub.id))} />
                <div>
                  <p className="font-sans-main font-black text-ink text-base">{sub.name}</p>
                  <p className="font-mono-main text-ink-mute mt-1 text-[12px]">
                    {trStored(sub.bank)} · {interval > 1 ? `${sub.renewalDay} ${MONTHS[next.getMonth()]}` : tr('Day {n}', { n: sub.renewalDay })}{sub.reminderTime ? ` · ${to12Hour(sub.reminderTime)}` : ''} · {cycleName(interval)}
                  </p>
                  <p className="font-mono-main font-bold mt-1 text-[12px]" style={{ color: soon ? 'var(--rust)' : 'var(--ink)', opacity: soon ? 1 : 0.35 }}>{countdownLabel(daysLeft)}</p>
                </div>
                <div className="text-end pe-8">
                  <p className="font-mono-main font-black text-xl">{formatEGP(sub.cost)}</p>
                  {interval > 1 && <p className="font-mono-main text-ink-mute mt-0.5 text-[10px]">≈ {formatEGP(Math.round(sub.cost / interval))} {tr('/mo')}</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <SubscriptionModal isOpen={modal.open} onClose={() => setModal((m) => ({ ...m, open: false }))} initial={modal.sub} onSave={save} />
      <SalaryModal isOpen={salaryOpen} onClose={() => setSalaryOpen(false)} current={salary} onConfirm={setSalary} />
    </div>
  );
};
