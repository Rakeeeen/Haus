import React from 'react';
import { instapayFee } from '@/domain/finance/fees';
import { formatExactEGP } from '@/domain/finance/money';
import { ChoiceGrid, Field } from '@/features/finance/components/forms';

export type FeeChoice = 'instapay' | 'none';

/** How a withdrawal left the bank: sent by InstaPay (which charges for it) or taken as cash / paid by card. */
export const FeeField: React.FC<{ amount: number; value: FeeChoice; onChange: (value: FeeChoice) => void }> = ({ amount, value, onChange }) => {
  const fee = instapayFee(amount);
  return (
    <Field label="Fee">
      <ChoiceGrid
        options={[
          { value: 'instapay', label: 'InstaPay', sub: fee ? `+ ${formatExactEGP(fee)}` : '0.1% · min 0.50' },
          { value: 'none', label: 'No fee', sub: 'Cash or card' },
        ]}
        value={value}
        onChange={onChange}
      />
    </Field>
  );
};
