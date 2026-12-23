import React, { useEffect, useState } from 'react';
import { AppModal } from '@/ui/AppModal';
import { evalAmount, formatEGP } from '@/domain/finance/money';
import { AmountInput, Field, ModalForm } from '@/features/finance/components/forms';
import { tr } from '@/lib/i18n';

/**
 * Hamed's monthly salary, set by hand when it changes: what Hamed's Share is worked out from (the salary less Payit), here and
 * in what the MCP server answers. Opens on the current salary; the amount can be a sum ("6500+500").
 */
export const SalaryModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  current: number;
  onConfirm: (salary: number) => Promise<void> | void;
}> = ({ isOpen, onClose, current, onConfirm }) => {
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) setAmount(String(current));
  }, [isOpen, current]);

  const typed = evalAmount(amount);
  const valid = Number.isFinite(typed) && typed > 0;
  const error = amount === '' ? tr('Enter the amount') : !valid ? tr('Check the amount') : null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    try {
      await onConfirm(typed);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppModal isOpen={isOpen} onClose={onClose} title={tr('Monthly salary')} raw maxWidth="max-w-sm">
      <ModalForm onSubmit={submit} disabled={!!error || saving} submitLabel={error ?? tr('Salary becomes {amount}', { amount: formatEGP(typed) })}>
        <Field label={tr('Amount')} hint={tr('Hamed\'s Share is what is left of it after Payit.')}>
          <AmountInput value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus />
        </Field>
      </ModalForm>
    </AppModal>
  );
};
