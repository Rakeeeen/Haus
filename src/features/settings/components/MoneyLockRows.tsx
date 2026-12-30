import React, { useState } from 'react';
import { addThisDevice, answerDevice, moneyLockAvailable, removeDevice, unlockForGood, useMoneyLock } from '@/data/moneyLock';
import { lockState, type MoneyKey } from '@/domain/moneyLock';
import { openThen, useLockAction } from '@/shared/moneyLock/useLockAction';
import { AppModal } from '@/ui/AppModal';
import { Button } from '@/ui/Button';
import { SettingGroup, SettingRow } from '@/ui/SettingRow';
import { Switch } from '@/ui/Switch';
import { locale } from '@/lib/lang';
import { tr } from '@/lib/i18n';

const added = (key: MoneyKey) => tr('added {date}', { date: new Date(key.addedAt).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }) });

/** Locking the money behind the fingerprint, and the devices that open it (SPEC 3.7). Hamed's alone. */
export const MoneyLockRows: React.FC = () => {
  const { lock } = useMoneyLock();
  const { busy, error, run } = useLockAction();
  const [asking, setAsking] = useState(false);
  if (!moneyLockAvailable()) return null;
  const on = lockState(lock) !== 'off';

  return (
    <SettingGroup title={tr('Money lock')}>
      <SettingRow label={tr('Lock money behind your fingerprint')} hint={error || tr('Haus’s server asks for it before it gives the money to any device.')}>
        <Switch on={on} disabled={busy} label={tr('Lock money behind your fingerprint')}
          onChange={(next) => (next ? setAsking(true) : void run(() => openThen(lock, unlockForGood)))} />
      </SettingRow>
      {lock.keys.map((key) => (
        <SettingRow key={key.id} nested label={key.name} hint={added(key)}>
          {lock.keys.length > 1 && (
            <Button size="sm" tone="ghost" disabled={busy} onClick={() => void run(() => openThen(lock, () => removeDevice(key.id)))}>{tr('Remove')}</Button>
          )}
        </SettingRow>
      ))}
      {lock.pending.map((key) => (
        <SettingRow key={key.id} nested label={key.name} hint={tr('Asks to open the money')}>
          <div className="flex gap-2">
            <Button size="sm" disabled={busy} onClick={() => void run(() => openThen(lock, () => answerDevice(key.id, true)))}>{tr('Allow')}</Button>
            <Button size="sm" tone="ghost" disabled={busy} onClick={() => void run(() => openThen(lock, () => answerDevice(key.id, false)))}>{tr('Decline')}</Button>
          </div>
        </SettingRow>
      ))}
      <AppModal isOpen={asking} onClose={() => setAsking(false)} title={tr('Turn the money lock on?')}
        confirm={{
          message: tr('Money will open only on devices you register. This one is registered now; add each other one from its Money page. Lose them all, and the lock can only be undone from the Firebase console.'),
          confirmText: tr('Turn it on'),
          cancelText: tr('Cancel'),
          onConfirm: () => { setAsking(false); void run(addThisDevice); },
        }} />
    </SettingGroup>
  );
};
