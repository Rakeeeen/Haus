import { FINANCE_ICON } from '@/ui/sketchIcons.data';
import { BigCardHeader } from '@/features/home/components/BigCardTitle';
import { CardFoot } from '@/features/home/components/CardFoot';
import React from 'react';
import { formatAmount } from '@/domain/finance/money';
import { MaskedValue } from '@/ui/MaskedValue';
import { FinanceVector } from '@/features/home/components/visuals';
import { tr } from '@/lib/i18n';

/** The big card's body for Finance: the physical total, masked like the Finance page itself. */
export const FinanceCardBody: React.FC<{ totalPhysical: number }> = ({ totalPhysical }) => (
  <div className="flex-1 flex flex-col justify-between">
    <BigCardHeader title={tr('FINANCE')} drawing={FINANCE_ICON} icon={(size) => <FinanceVector size={size} />} />

    <div className="flex items-end gap-4 max-sm:flex-1 max-sm:items-center max-sm:justify-center">
      <div className="flex items-baseline gap-2">
        {totalPhysical > 0 ? (
          <MaskedValue align="start-center-phone" className="text-4xl sm:text-5xl lg:text-6xl leading-none numeral-box">
            <span className="font-mono-main font-black text-ink">
              {formatAmount(totalPhysical)}
            </span>
            <span className="font-mono-main text-2xl font-bold text-ink-mute ms-2">{tr('EGP')}</span>
          </MaskedValue>
        ) : (
          <span className="font-mono-main text-4xl sm:text-5xl lg:text-6xl font-black text-ink leading-none numeral-box">—</span>
        )}
      </div>
    </div>
    <CardFoot label={tr('Open Finance')} />
  </div>
);
