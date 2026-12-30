import React, { useEffect, useState } from 'react';
import { keysHere, myKeyId } from '@/data/deviceKey';
import { addThisDevice, openMoney, prepareChallenge } from '@/data/moneyLock';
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
  /** Whether this device holds a key, and whether it has used it here; null until it has been asked. */
  const [here, setHere] = useState<{ has: boolean; sure: boolean } | null>(null);
  const [justAsked, setAsked] = useState(false);
  const [mine, setMine] = useState<string | null>(null);
  // Asked a moment ago, or on an earlier visit: the key this device made is still waiting.
  const asked = justAsked || lock.pending.some((k) => k.id === mine);

  useEffect(() => {
    void prepareChallenge().catch(() => { /* asked again at the press */ });
    void Promise.all([keysHere(lock.keys), keysHere(lock.keys, true)]).then(([held, used]) => setHere({ has: held.length > 0, sure: used.length > 0 }));
    void myKeyId().then(setMine);
  }, [lock.keys]);

  const has = here?.has ?? false;
  const open = () => void run(async () => { if (!(await openMoney(lock, tr('open your money')))) setHere({ has: false, sure: false }); });
  const register = () => void run(async () => { if ((await addThisDevice(lock)) === 'pending') setAsked(true); });

  return (
    <div className="card max-w-md mx-auto flex flex-col items-center gap-4 p-8 text-center">
      <BiometricMark asking={busy} />
      <h2 className="text-[20px] font-black text-ink">{tr('Money is locked')}</h2>
      <p className="text-[14px] text-ink-mute">
        {asked ? tr('Now say yes from a device that can already open it: a card shows there, and in Settings → Security.')
          : here && !has ? tr('This device has no key to your money yet.')
            : byFace(tr('Face ID opens it, and Haus’s server checks it.'), tr('Your fingerprint opens it, and Haus’s server checks it.'))}
      </p>
      {error && <p role="alert" className="text-[14px] text-rust">{error}</p>}
      {!asked && here && (
        <Button className="w-full" disabled={busy} onClick={has ? open : register}>
          {busy ? <Spinner /> : has ? byFace(tr('Open with Face ID'), tr('Open with fingerprint')) : tr('Register this device')}
        </Button>
      )}
      {/* A passkey of this website may have synced here, or not: until it has opened here, the other way is offered too. */}
      {!asked && here && has && (!here.sure || error) && <Button tone="ghost" size="sm" disabled={busy} onClick={register}>{tr('Register this device')}</Button>}
    </div>
  );
};
