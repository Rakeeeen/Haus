import React from 'react';
import type { BankSms } from '@/domain/finance/bankSms';
import type { SmsPreview } from '@/domain/finance/smsInbox';
import type { PendingSms } from '@/domain/finance/types';
import { sectionLabel } from '@/features/finance/components/labels';
import { EmptyState } from '@/features/finance/components/lists';
import { SmsCard } from '@/features/finance/components/SmsCard';
import { tr } from '@/lib/i18n';

/** The bank messages the iPhone sent, waiting for a yes. Nothing here touches the books until a card is confirmed. */
export const SmsTab: React.FC<{
  previews: SmsPreview[];
  privacyMode: boolean;
  onConfirm: (item: PendingSms, sms: BankSms) => Promise<void>;
  onEdit: (item: PendingSms, sms: BankSms) => void;
  onDismiss: (item: PendingSms) => void;
}> = ({ previews, privacyMode, onConfirm, onEdit, onDismiss }) => (
  <section>
    <p className={`${sectionLabel} mb-4`}>{previews.length ? tr('Waiting for you · {n}', { n: previews.length }) : tr('Bank messages')}</p>
    {previews.length === 0 ? (
      <EmptyState>{tr('Nothing waiting.')}</EmptyState>
    ) : (
      <div className="flex flex-col gap-4">
        {previews.map((preview) => {
          const { item, read } = preview;
          return (
            <SmsCard
              key={item.id}
              preview={preview}
              privacyMode={privacyMode}
              onConfirm={async () => { if (read) await onConfirm(item, read.sms); }}
              onEdit={() => { if (read) onEdit(item, read.sms); }}
              onDismiss={() => onDismiss(item)}
            />
          );
        })}
      </div>
    )}
  </section>
);
