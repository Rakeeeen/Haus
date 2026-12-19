import { useEffect, useState } from 'react';
import { evalAmount } from '@/domain/finance/money';
import type { FinanceBanks, Subscription } from '@/domain/finance/types';
import { BANK_KEYS, BANK_LABELS } from '@/features/finance/components/visuals';

type BankKey = keyof FinanceBanks;
const bankKeyOf = (name: string): BankKey => BANK_KEYS.find((k) => BANK_LABELS[k] === name) ?? 'cib';
const pad2 = (n: number) => String(n).padStart(2, '0');

/** What the form holds. `month` (0–11) is the month a plan billed every few months renews in: its cycle counts from it. */
interface Draft { name: string; cost: string; day: string; time: string; bank: BankKey; cycle: number; month: number }

const draftOf = (sub: Subscription | null): Draft => ({
  name: sub?.name ?? '',
  cost: sub ? String(sub.cost) : '',
  day: sub ? String(sub.renewalDay) : '',
  time: sub?.reminderTime || '09:00',
  bank: sub ? bankKeyOf(sub.bank) : 'cib',
  cycle: sub?.intervalMonths ?? 1,
  month: sub?.startDate ? Number(sub.startDate.split('-')[1]) - 1 : new Date().getMonth(),
});

/** The plan form's fields, started afresh from `initial` each time it opens, and the plan they make (null until they can). */
export function useSubscriptionForm(isOpen: boolean, initial: Subscription | null) {
  const [draft, setDraft] = useState<Draft>(() => draftOf(initial));
  useEffect(() => {
    if (isOpen) setDraft(draftOf(initial));
  }, [isOpen, initial]);

  const set = <K extends keyof Draft>(key: K) => (value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const build = (): Subscription | null => {
    const { name, cost, day, time, bank, cycle, month } = draft;
    if (!name.trim() || !cost || !day) return null;
    return {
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
    };
  };

  return { draft, set, build };
}
