import React from 'react';
import { instapayFee } from '@/domain/finance/fees';
import { formatEGP } from '@/domain/finance/money';
import { ChoiceGrid, Field } from '@/features/finance/components/forms';
import { tr } from '@/lib/i18n';

export type FeeChoice = 'instapay' | 'none';

/** How a withdrawal left the bank: sent by InstaPay (which charges for it) or taken as cash / paid by card. */
export const FeeField: React.FC<{ amount: number; value: FeeChoice; onChange: (value: FeeChoice) => void }> = ({ amount, value, onChange }) => {
  const fee = instapayFee(amount);
  return (
    <Field label={tr('Fee')}>
      <ChoiceGrid
        options={[
          { value: 'instapay', label: 'InstaPay', sub: fee ? `+ ${formatEGP(fee)}` : '0.1% · min 0.50' },
          { value: 'none', label: tr('No fee'), sub: tr('Cash or card') },
        ]}
        value={value}
        onChange={onChange}
      />
    </Field>
  );
};
