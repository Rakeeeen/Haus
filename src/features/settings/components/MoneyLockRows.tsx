import React, { useEffect, useState } from 'react';
import { addThisDevice, letIn, moneyLockAvailable, prepareChallenge, removeDevice, turnAway, unlockForGood, useMoneyLock, useThisDevice } from '@/data/moneyLock';
import { lockState, type MoneyKey } from '@/domain/moneyLock';
import { openThen, useLockAction } from '@/shared/moneyLock/useLockAction';
import { byFace } from '@/shared/account/biometric';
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
  const device = useThisDevice(lock);
  const canSay = device.holds && !device.waiting;
  const [asking, setAsking] = useState(false);
  const on = lockState(lock) !== 'off';
  // Ready before the press, so the fingerprint is asked straight from it.
  useEffect(() => { if (moneyLockAvailable()) void prepareChallenge(on ? 'change' : 'open').catch(() => { /* asked again at the press */ }); }, [on]);
  if (!moneyLockAvailable()) return null;
  const label = byFace(tr('Lock money behind Face ID'), tr('Lock money behind your fingerprint'));

  return (
    <SettingGroup title={tr('Money lock')}>
      <SettingRow label={label} hint={error || tr('Haus’s server asks for it before it gives the money to any device.')}>
        <Switch on={on} disabled={busy} label={label}
          onChange={(next) => (next ? setAsking(true) : void run(() => unlockForGood(lock)))} />
      </SettingRow>
      {lock.keys.map((key) => (
        <SettingRow key={key.id} nested label={key.name} hint={added(key)}>
          {lock.keys.length > 1 && (
            <Button size="sm" tone="ghost" disabled={busy} onClick={() => void run(() => removeDevice(lock, key.id))}>{tr('Remove')}</Button>
          )}
        </SettingRow>
      ))}
      {/* Only a device whose key is in can say yes or no; on any other, the request says where to go (SPEC 3.7). */}
      {lock.pending.map((key) => (
        <SettingRow key={key.id} nested label={key.name}
          hint={canSay ? tr('Asks to open the money') : tr('Waiting for a yes from {device}', { device: lock.keys.map((k) => k.name).join('، ') })}>
          {canSay && (
            <div className="flex gap-2">
              <Button size="sm" disabled={busy} onClick={() => void run(() => letIn(lock, key.id))}>{tr('Allow')}</Button>
              <Button size="sm" tone="ghost" disabled={busy} onClick={() => void run(() => openThen(lock, () => turnAway(key.id)))}>{tr('Decline')}</Button>
            </div>
          )}
        </SettingRow>
      ))}
      <AppModal isOpen={asking} onClose={() => setAsking(false)} title={tr('Turn the money lock on?')}
        confirm={{
          message: tr('Money will open only on devices you register. This one is registered now; add each other one from its Money page. Lose them all, and the lock can only be undone from the Firebase console.'),
          confirmText: tr('Turn it on'),
          cancelText: tr('Cancel'),
          onConfirm: () => { setAsking(false); void run(() => addThisDevice(lock)); },
        }} />
    </SettingGroup>
  );
};
