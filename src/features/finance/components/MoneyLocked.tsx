import React, { useEffect, useState } from 'react';
import { keysHere } from '@/data/deviceKey';
import { addThisDevice, openMoney, prepareChallenge, useThisDevice } from '@/data/moneyLock';
import type { MoneyLock } from '@/domain/moneyLock';
import { useLockAction } from '@/shared/moneyLock/useLockAction';
import { Button } from '@/ui/Button';
import { Spinner } from '@/ui/Spinner';
import { BiometricMark } from '@/shared/account/BiometricMark';
import { byFace } from '@/shared/account/biometric';
import { tr } from '@/lib/i18n';

/** What the money page shows while the lock is shut: the fingerprint, or making this device's key. */
export const MoneyLocked: React.FC<{ lock: MoneyLock }> = ({ lock }) => {
  const { busy, error, run } = useLockAction();
  const device = useThisDevice(lock);
  /** Whether this device has opened the money with its key before (a passkey that only synced here hasn't). */
  const [sure, setSure] = useState(false);
  const [justAsked, setAsked] = useState(false);
  // Asked a moment ago, or on an earlier visit: the key this device made is still waiting.
  const asked = justAsked || device.waiting;

  useEffect(() => {
    void prepareChallenge().catch(() => { /* asked again at the press */ });
    void keysHere(lock.keys, true).then((used) => setSure(used.length > 0));
  }, [lock.keys]);

  const open = () => void run(async () => { await openMoney(lock, tr('open your money')); });
  const register = () => void run(async () => { if ((await addThisDevice(lock)) === 'pending') setAsked(true); });

  return (
    <div className="card max-w-md mx-auto flex flex-col items-center gap-4 p-8 text-center">
      <BiometricMark asking={busy} />
      <h2 className="text-[20px] font-black text-ink">{tr('Money is locked')}</h2>
      <p className="text-[14px] text-ink-mute">
        {asked ? tr('Now open Haus on {device} and say yes there (Settings → Security). This one can’t say yes to itself.', { device: lock.keys.map((k) => k.name).join('، ') })
          : device.known && !device.holds ? tr('This device has no key to your money yet.')
            : byFace(tr('Face ID opens it, and Haus’s server checks it.'), tr('Your fingerprint opens it, and Haus’s server checks it.'))}
      </p>
      {error && <p role="alert" className="text-[14px] text-rust">{error}</p>}
      {!asked && device.known && (
        <Button className="w-full" disabled={busy} onClick={device.holds ? open : register}>
          {busy ? <Spinner /> : device.holds ? byFace(tr('Open with Face ID'), tr('Open with fingerprint')) : tr('Register this device')}
        </Button>
      )}
      {/* A passkey of this website may have synced here, or not: until it has opened here, the other way is offered too. */}
      {!asked && device.holds && (!sure || error) && <Button tone="ghost" size="sm" disabled={busy} onClick={register}>{tr('Register this device')}</Button>}
    </div>
  );
};
