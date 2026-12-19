import React from 'react';
import { toLatinDigits } from '@/domain/digits';
import type { Subscription } from '@/domain/finance/types';
import { CYCLES, MONTHS, cycleChoice } from '@/features/finance/components/cycles';
import { ChoiceGrid, Field, ModalForm, SumInput, TextInput } from '@/features/finance/components/forms';
import { useSubscriptionForm } from '@/features/finance/components/useSubscriptionForm';
import { BANK_KEYS, BANK_LABELS } from '@/features/finance/components/visuals';
import { AppModal } from '@/ui/AppModal';
import { TimePicker } from '@/ui/TimePicker';
import { tr, trStored } from '@/lib/i18n';

/** Adding a plan, or changing one. */
export const SubscriptionModal: React.FC<{ isOpen: boolean; onClose: () => void; initial: Subscription | null; onSave: (sub: Subscription) => void }> = ({ isOpen, onClose, initial, onSave }) => {
  const { draft, set, build } = useSubscriptionForm(isOpen, initial);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const sub = build();
    if (!sub) return;
    onSave(sub);
    onClose();
  };

  return (
    <AppModal isOpen={isOpen} onClose={onClose} title={initial ? tr('Edit Payit') : tr('Add Payit')} raw maxWidth="max-w-sm">
      <ModalForm onSubmit={submit} scrollable submitLabel={initial ? tr('Save Changes') : tr('Add Payit')}>
        <Field label={tr('Name')}>
          <TextInput type="text" placeholder={tr('e.g. Netflix, Spotify')} value={draft.name} onChange={(e) => set('name')(e.target.value)} required autoFocus />
        </Field>
        <Field label={tr('Cost — EGP')}>
          <SumInput look="amount" placeholder={tr('e.g. {n}', { n: 250 })} value={draft.cost} onChange={(e) => set('cost')(e.target.value)} required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={tr('Renewal day')}>
            <TextInput inputMode="numeric" placeholder={tr('e.g. {n}', { n: 15 })} value={draft.day} onChange={(e) => set('day')(toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 2))} required />
          </Field>
          <Field label={tr('Reminder time')}>
            <TimePicker value={draft.time} onChange={set('time')} ariaLabel={tr('Reminder time')} />
          </Field>
        </div>
        <Field label={tr('Billing cycle')}>
          <ChoiceGrid columns={3} options={CYCLES.map((iv) => ({ value: iv, label: cycleChoice(iv) }))} value={draft.cycle} onChange={set('cycle')} />
        </Field>
        {draft.cycle > 1 && (
          <Field label={tr('Renews in')} hint={tr('The month it bills — every cycle is counted from it.')}>
            <ChoiceGrid columns={4} options={MONTHS.map((label, i) => ({ value: i, label }))} value={draft.month} onChange={set('month')} />
          </Field>
        )}
        <Field label={tr('Payment account')}>
          <ChoiceGrid options={BANK_KEYS.map((k) => ({ value: k, label: trStored(BANK_LABELS[k]) }))} value={draft.bank} onChange={set('bank')} />
        </Field>
      </ModalForm>
    </AppModal>
  );
};
