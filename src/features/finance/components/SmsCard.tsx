import React, { useState } from 'react';
import { TAWARRU, bucketName, type BucketInfo } from '@/domain/finance/buckets';
import { formatEGP } from '@/domain/finance/money';
import { applyMove, type MoneyMove } from '@/domain/finance/moves';
import { smsInBucket, smsTitle, type SmsPreview } from '@/domain/finance/smsInbox';
import type { FinanceBanks, FinanceBuckets } from '@/domain/finance/types';
import { Button } from '@/ui/Button';
import { useMediaQuery } from '@/ui/useElementHeight';
import { ChoiceGrid } from '@/features/finance/components/forms';
import { useHeld } from '@/features/finance/components/useHeld';
import { BANK_LABELS, BANK_VECTORS, MaskedValue } from '@/features/finance/components/visuals';
import { tr, trStored } from '@/lib/i18n';
import { isRtl, locale } from '@/lib/lang';

type Read = NonNullable<SmsPreview['read']>;

/** Anything to look at before confirming: a second booking, a bank that disagrees, or a move that can't be made. */
const notesOf = ({ sms, after, recordedAt }: Read, error: string | null): string[] => [
  ...(error ? [error] : []),
  ...(recordedAt ? [tr('Already booked on {date}', { date: new Date(recordedAt).toLocaleDateString(locale(), { day: 'numeric', month: 'short' }) })] : []),
  ...(sms.balance !== undefined && Math.abs(sms.balance - after) >= 0.01 ? [tr('The bank says {amount} is left', { amount: formatEGP(sms.balance) })] : []),
];

/** One line of what confirming changes: its name where the line starts, its figures where it ends. */
const Line: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex items-center justify-between gap-4 min-h-12 border-t border-ink/8">
    <dt className="whitespace-nowrap font-sans-main text-[14px] text-ink-mute">{label}</dt>
    <dd className="flex items-center gap-2 whitespace-nowrap font-mono-main text-[12px] sm:text-[16px] text-ink">{children}</dd>
  </div>
);

/** A balance as it is and as it will be, read in the page's direction. */
const Change: React.FC<{ from: number; to: number; privacyMode: boolean }> = ({ from, to, privacyMode }) => (
  <>
    <span className="text-ink-mute"><MaskedValue disabled={!privacyMode}>{formatEGP(from)}</MaskedValue></span>
    <span aria-hidden className="text-ink-faint">{isRtl() ? '←' : '→'}</span>
    <span className="font-black"><MaskedValue disabled={!privacyMode}>{formatEGP(to)}</MaskedValue></span>
  </>
);

/**
 * One waiting bank message, top to bottom: what happened and how much; what confirming changes, a line each; a wallet for it if
 * wanted (a second press takes it off); the choice. Its words are shown only when Haus can't read it.
 */
export const SmsCard: React.FC<{
  preview: SmsPreview;
  banks: FinanceBanks;
  buckets: FinanceBuckets;
  /** The wallets there are, in their order. */
  bucketList: BucketInfo[];
  privacyMode: boolean;
  onConfirm: (move: MoneyMove) => Promise<void>;
  onEdit: (bucket: string | null) => void;
  onDismiss: () => void;
}> = ({ preview, banks: liveBanks, buckets: liveBuckets, bucketList, privacyMode, onConfirm, onEdit, onDismiss }) => {
  // One press books it once, however long the writes take; what the card said when it was pressed stays on it till it goes.
  const [booking, setBooking] = useState(false);
  const { shown: { preview: { item, read }, banks, buckets }, hold, release } = useHeld({ preview, banks: liveBanks, buckets: liveBuckets });
  const [bucket, setBucket] = useState('');
  // Four names don't fit across a phone.
  const phone = useMediaQuery('(max-width: 639px)');
  // A wallet removed since it was picked counts as none.
  const picked = bucketList.find((b) => b.id === bucket) ?? null;

  const dismiss = <Button tone="ghost" size="sm" onClick={onDismiss}>{tr('Dismiss')}</Button>;
  if (!read) {
    return (
      <article className="card flex flex-col gap-3 !p-5 sm:!p-6">
        <p className="font-sans-main text-[16px] font-bold text-rust">{tr('Haus can\'t read this one')}</p>
        {/* Nothing else says which message this is. */}
        <p dir="auto" className="line-clamp-3 text-[14px] leading-relaxed text-ink-mute">{item.text}</p>
        <div className="flex justify-end">{dismiss}</div>
      </article>
    );
  }

  const { sms, before, after } = read;
  const { move, error } = smsInBucket(read.move, picked?.id ?? null, banks, buckets);
  const Vector = BANK_VECTORS[sms.bank];
  const incoming = sms.type === 'deposit';
  const confirm = async () => {
    hold();
    setBooking(true);
    try {
      await onConfirm(move);
    } catch (error) {
      release();
      setBooking(false);
      throw error;
    }
  };

  return (
    <article className="card flex flex-col !p-5 sm:!p-8">
      <header className="flex items-center gap-4 pb-5">
        <span className="shrink-0"><Vector balance={before} /></span>
        <div className="min-w-0 flex-1">
          <p className="font-sans-main text-[18px] font-black leading-7 text-ink">{smsTitle(sms)}</p>
          {/* A line each on a phone, so a name isn't broken in half. */}
          <p className="font-sans-main text-[14px] leading-6 text-ink-mute">
            <span className="block sm:inline">{trStored(BANK_LABELS[sms.bank])}</span>
            {sms.party && <><span className="max-sm:hidden"> · </span><bdi className="block sm:inline break-words">{sms.party}</bdi></>}
          </p>
        </div>
        <p className={`shrink-0 font-mono-main text-[24px] sm:text-[32px] font-black ${incoming ? 'text-forest' : 'text-ink'}`}>{incoming ? '+' : '−'}{formatEGP(sms.amount)}</p>
      </header>

      {/* Across a wide card: what changes on the side reading starts from, narrower, and the wallets beside it, with the room
          to stand in one line. */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start lg:gap-10">
        <dl>
          <Line label={tr('Bank balance')}><Change from={before} to={after} privacyMode={privacyMode} /></Line>
          {!!move.fee && <Line label={tr('InstaPay fee')}>{formatEGP(move.fee)}</Line>}
          {/* There whether or not one is picked, so picking moves nothing under the pointer. */}
          {bucketList.length > 0 && (
            <Line label={tr('Bucket balance')}>
              {picked
                ? <Change from={buckets[picked.id] || 0} to={applyMove(banks, buckets, move).buckets[picked.id]} privacyMode={privacyMode} />
                : <span className="text-ink-faint">—</span>}
            </Line>
          )}
        </dl>

        {bucketList.length > 0 && (
          <div className="flex flex-col border-t border-ink/8 pb-4 lg:pb-0">
            <p className="flex items-center min-h-12 font-sans-main text-[14px] text-ink-mute">{tr('Bucket, if you like')}</p>
            <ChoiceGrid
              columns={phone ? 2 : bucketList.length}
              options={bucketList.map((b) => ({ value: b.id, label: bucketName(b) }))}
              value={picked?.id ?? null}
              onChange={(id) => setBucket(id === picked?.id ? '' : id)}
            />
            {picked?.id === TAWARRU && move.type === 'withdraw' && <p className="pt-2 font-sans-main text-[14px] text-ink-mute">{tr('Taking from Tawarru\' is logged as a debt you owe yourself.')}</p>}
          </div>
        )}
      </div>

      {notesOf(read, error).map((note) => <p key={note} role="status" className="pb-3 lg:pt-3 font-sans-main text-[14px] text-rust">{note}</p>)}

      {/* The yes first, where reading starts; letting it go, alone at the other end. */}
      <div className="spring-group flex items-center gap-2 border-t border-ink/8 pt-5 lg:mt-3">
        <Button tone="ink" onClick={confirm} disabled={booking || !!error} className="max-sm:flex-1 sm:min-w-56">{tr('Confirm')}</Button>
        <Button tone="outline" onClick={() => onEdit(picked?.id ?? null)}>{tr('Edit')}</Button>
        <span className="sm:flex-1" />
        {dismiss}
      </div>
    </article>
  );
};
