import React, { useState } from 'react';
import { bucketName, type BucketInfo } from '@/domain/finance/buckets';
import { evalAmount, formatEGP } from '@/domain/finance/money';
import { applyMove, type MoneyMove } from '@/domain/finance/moves';
import { smsInBuckets, smsTitle, type SmsPreview } from '@/domain/finance/smsInbox';
import type { FinanceBanks, FinanceBuckets } from '@/domain/finance/types';
import { Button } from '@/ui/Button';
import { useHeld } from '@/features/finance/components/useHeld';
import { SmsWallets } from '@/features/finance/components/SmsWallets';
import { MaskedValue } from '@/ui/MaskedValue';
import { BANK_LABELS } from '@/domain/finance/banks';
import { BANK_VECTORS } from '@/features/finance/components/visuals';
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
 * wanted, or several with a part each (a second press takes one off); the choice. Its words are shown only when Haus can't read it.
 */
export const SmsCard: React.FC<{
  preview: SmsPreview;
  banks: FinanceBanks;
  buckets: FinanceBuckets;
  /** The wallets there are, in their order. */
  bucketList: BucketInfo[];
  privacyMode: boolean;
  onConfirm: (move: MoneyMove) => Promise<void>;
  /** Opens the money window, with the wallet picked here when it is just one. */
  onEdit: (bucket: string | null) => void;
  onDismiss: () => void;
}> = ({ preview, banks: liveBanks, buckets: liveBuckets, bucketList, privacyMode, onConfirm, onEdit, onDismiss }) => {
  // One press books it once, however long the writes take; what the card said when it was pressed stays on it till it goes.
  const [booking, setBooking] = useState(false);
  const { shown: { preview: { item, read }, banks, buckets }, hold, release } = useHeld({ preview, banks: liveBanks, buckets: liveBuckets });
  const [ids, setIds] = useState<string[]>([]);
  const [typed, setTyped] = useState<Record<string, string>>({});
  // A wallet removed since it was picked counts as none.
  const picked = bucketList.filter((b) => ids.includes(b.id));
  const toggle = (id: string) => {
    setIds((now) => (now.includes(id) ? now.filter((one) => one !== id) : [...now, id]));
    // Figures typed for one set of wallets say nothing about another.
    setTyped({});
  };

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
  const given = Object.fromEntries(Object.entries(typed).filter(([, text]) => text.trim()).map(([id, text]) => [id, evalAmount(text) || 0]));
  const { move, left, error } = smsInBuckets(read.move, picked.map((b) => b.id), given, banks, buckets);
  const next = applyMove(banks, buckets, move);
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
          {bucketList.length > 0 && picked.length < 2 && (
            <Line label={tr('Bucket balance')}>
              {picked.length
                ? <Change from={buckets[picked[0].id] || 0} to={next.buckets[picked[0].id]} privacyMode={privacyMode} />
                : <span className="text-ink-faint">—</span>}
            </Line>
          )}
          {picked.length > 1 && picked.filter((b) => move.shares?.[b.id]).map((b) => (
            <Line key={b.id} label={bucketName(b)}><Change from={buckets[b.id] || 0} to={next.buckets[b.id] || 0} privacyMode={privacyMode} /></Line>
          ))}
        </dl>

        {bucketList.length > 0 && (
          <SmsWallets
            wallets={bucketList} picked={picked} move={move} typed={typed} left={left} onToggle={toggle}
            onType={(id, text) => setTyped((now) => ({ ...now, [id]: text }))}
          />
        )}
      </div>

      {notesOf(read, error).map((note) => <p key={note} role="status" className="pb-3 lg:pt-3 font-sans-main text-[14px] text-rust">{note}</p>)}

      {/* The yes first, where reading starts; letting it go, alone at the other end. */}
      <div className="spring-group flex items-center gap-2 border-t border-ink/8 pt-5 lg:mt-3">
        <Button tone="ink" onClick={confirm} disabled={booking || !!error} className="max-sm:flex-1 sm:min-w-56">{tr('Confirm')}</Button>
        <Button tone="outline" onClick={() => onEdit(picked.length === 1 ? picked[0].id : null)}>{tr('Edit')}</Button>
        <span className="sm:flex-1" />
        {dismiss}
      </div>
    </article>
  );
};
