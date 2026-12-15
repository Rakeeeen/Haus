import { locale } from '@/lib/lang';
import React, { useState } from 'react';
import { smsTitle, type SmsPreview } from '@/domain/finance/smsInbox';
import { formatEGP } from '@/domain/finance/money';
import { Button } from '@/ui/Button';
import { captionLabel } from '@/features/finance/components/labels';
import { BANK_LABELS, BANK_VECTORS, MaskedValue } from '@/features/finance/components/visuals';
import { tr, trStored } from '@/lib/i18n';

type Read = NonNullable<SmsPreview['read']>;

const Figure: React.FC<{ label: string; value: number; privacyMode: boolean; strong?: boolean }> = ({ label, value, privacyMode, strong = false }) => (
  <div>
    <dt className={captionLabel}>{label}</dt>
    <dd className={`mt-1 whitespace-nowrap font-mono-main text-base ${strong ? 'font-black text-ink' : 'text-ink-mute'}`}>
      <MaskedValue disabled={!privacyMode}>{formatEGP(value)}</MaskedValue>
    </dd>
  </div>
);

/** Anything to look at before confirming: a second booking, a bank that disagrees, or a move that can't be made. */
const notesOf = ({ sms, after, error, recordedAt }: Read): string[] => [
  ...(error ? [error] : []),
  ...(recordedAt ? [tr('Already booked on {date}', { date: new Date(recordedAt).toLocaleDateString(locale(), { day: 'numeric', month: 'short' }) })] : []),
  ...(sms.balance !== undefined && Math.abs(sms.balance - after) >= 0.01 ? [tr('The bank says {amount} is left', { amount: formatEGP(sms.balance) })] : []),
];

const Summary: React.FC<{ read: Read; privacyMode: boolean }> = ({ read, privacyMode }) => {
  const { sms, move, before, after } = read;
  const Vector = BANK_VECTORS[sms.bank];
  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Vector balance={before} />
          <div className="min-w-0">
            <p className="font-sans-main font-black uppercase tracking-wider text-[12px] sm:text-[14px] text-ink">{smsTitle(sms)}</p>
            <p dir="auto" className="mt-1 break-words font-mono-main text-[12px] text-ink-mute">{[trStored(BANK_LABELS[sms.bank]), sms.party].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
        <p className="shrink-0 font-mono-main text-xl sm:text-2xl font-black text-ink">{sms.type === 'deposit' ? '+' : '−'}{formatEGP(sms.amount)}</p>
      </div>
      <dl className="flex flex-wrap gap-x-10 gap-y-3 border-t border-ink/12 pt-4">
        <Figure label={tr('Before')} value={before} privacyMode={privacyMode} />
        <Figure label={tr('After')} value={after} privacyMode={privacyMode} strong />
        {!!move.fee && <Figure label={tr('InstaPay fee')} value={move.fee} privacyMode={false} />}
      </dl>
      {notesOf(read).map((note) => <p key={note} role="status" className="font-mono-main text-[12px] text-rust">{note}</p>)}
    </>
  );
};

/** One waiting bank message: what confirming it would do, the message itself, and the choice. */
export const SmsCard: React.FC<{
  preview: SmsPreview;
  privacyMode: boolean;
  onConfirm: () => Promise<void>;
  onEdit: () => void;
  onDismiss: () => void;
}> = ({ preview: { item, read }, privacyMode, onConfirm, onEdit, onDismiss }) => {
  // One press books it once, however long the writes take.
  const [booking, setBooking] = useState(false);
  const confirm = async () => {
    setBooking(true);
    try {
      await onConfirm();
    } finally {
      setBooking(false);
    }
  };

  return (
    <article className="card flex flex-col gap-4 px-5 py-5 sm:px-8 sm:py-6">
      {read ? <Summary read={read} privacyMode={privacyMode} /> : <p className="font-mono-main text-[12px] text-rust">{tr('Haus can\'t read this one')}</p>}
      <p dir="auto" className="line-clamp-3 text-[12px] leading-relaxed text-ink-mute">{item.text}</p>
      <div className="spring-group flex flex-wrap items-center justify-end gap-2">
        <Button tone="ghost" size="sm" onClick={onDismiss} className="me-auto">{tr('Dismiss')}</Button>
        {read && <Button tone="outline" size="sm" onClick={onEdit}>{tr('Edit')}</Button>}
        {read && <Button tone="ink" size="sm" onClick={confirm} disabled={booking || !!read.error}>{tr('Confirm')}</Button>}
      </div>
    </article>
  );
};
