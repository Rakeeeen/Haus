import React, { useEffect } from 'react';
import { letIn, prepareChallenge, turnAway, useMoneyLock } from '@/data/moneyLock';
import { lockState } from '@/domain/moneyLock';
import { useLockAction } from '@/shared/moneyLock/useLockAction';
import { Button } from '@/ui/Button';
import { tr } from '@/lib/i18n';

/** A device asking to open the money, put to whoever can already open it (SPEC 3.7). */
export const NewKeyAsk: React.FC = () => {
  const { lock } = useMoneyLock();
  const { busy, error, run } = useLockAction();
  const asked = lock.pending[0];
  // Ready before the press, so the fingerprint is asked straight from it.
  useEffect(() => { if (asked) void prepareChallenge('change').catch(() => { /* asked again at the press */ }); }, [asked]);
  if (!asked || lockState(lock) !== 'open') return null;

  return (
    <div role="alertdialog" aria-label={tr('A new device wants to open your money')} className="fixed bottom-6 end-6 z-50 card p-6 w-72 text-start" style={{ borderColor: 'var(--rust)' }}>
      <p className="text-[14px] font-bold text-ink">{tr('A new device wants to open your money')}</p>
      <p className="mt-1 text-[14px] text-ink"><bdi>{asked.name}</bdi></p>
      <p className="mt-2 mb-4 text-[12px] text-ink-mute">{error || tr('Say yes only if it is yours and you have just registered it.')}</p>
      <div className="flex gap-2">
        <Button size="sm" className="flex-1" disabled={busy} onClick={() => void run(() => letIn(lock, asked.id))}>{tr('Allow')}</Button>
        <Button size="sm" tone="outline" className="flex-1" disabled={busy} onClick={() => void run(() => turnAway(asked.id))}>{tr('Decline')}</Button>
      </div>
    </div>
  );
};
