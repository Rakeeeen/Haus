import React from 'react';
import type { BankSms } from '@/domain/finance/bankSms';
import type { SmsPreview } from '@/domain/finance/smsInbox';
import type { PendingSms } from '@/domain/finance/types';
import { sectionLabel } from '@/features/finance/components/labels';
import { EmptyState } from '@/features/finance/components/lists';
import { SmsCard } from '@/features/finance/components/SmsCard';
import { SmsSetup } from '@/features/finance/components/SmsSetup';

/** The bank messages the iPhone sent, waiting for a yes. Nothing here touches the books until a card is confirmed. */
export const SmsTab: React.FC<{
  previews: SmsPreview[];
  privacyMode: boolean;
  onConfirm: (item: PendingSms, sms: BankSms) => Promise<void>;
  onEdit: (item: PendingSms, sms: BankSms) => void;
  onDismiss: (item: PendingSms) => void;
}> = ({ previews, privacyMode, onConfirm, onEdit, onDismiss }) => (
  <section className="max-w-3xl">
    <p className={`${sectionLabel} mb-4`}>{previews.length ? `Waiting for you · ${previews.length}` : 'Bank messages'}</p>
    {previews.length === 0 ? (
      <EmptyState>Nothing waiting.</EmptyState>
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
    <SmsSetup />
  </section>
);
