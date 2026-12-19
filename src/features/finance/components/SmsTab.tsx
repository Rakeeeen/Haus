import React from 'react';
import type { BankSms } from '@/domain/finance/bankSms';
import type { BucketInfo } from '@/domain/finance/buckets';
import type { MoneyMove } from '@/domain/finance/moves';
import type { SmsPreview } from '@/domain/finance/smsInbox';
import type { FinanceBanks, FinanceBuckets, PendingSms } from '@/domain/finance/types';
import { sectionLabel } from '@/features/finance/components/labels';
import { EmptyState } from '@/features/finance/components/lists';
import { SmsCard } from '@/features/finance/components/SmsCard';
import { tr } from '@/lib/i18n';

/** The bank messages the iPhone sent, waiting for a yes. Nothing here touches the books until a card is confirmed. */
export const SmsTab: React.FC<{
  previews: SmsPreview[];
  banks: FinanceBanks;
  buckets: FinanceBuckets;
  bucketList: BucketInfo[];
  privacyMode: boolean;
  onConfirm: (item: PendingSms, move: MoneyMove) => Promise<void>;
  onEdit: (item: PendingSms, sms: BankSms, bucket: string | null) => void;
  onDismiss: (item: PendingSms) => void;
}> = ({ previews, banks, buckets, bucketList, privacyMode, onConfirm, onEdit, onDismiss }) => (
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
              banks={banks}
              buckets={buckets}
              bucketList={bucketList}
              privacyMode={privacyMode}
              onConfirm={(move) => onConfirm(item, move)}
              onEdit={(bucket) => { if (read) onEdit(item, read.sms, bucket); }}
              onDismiss={() => onDismiss(item)}
            />
          );
        })}
      </div>
    )}
  </section>
);
