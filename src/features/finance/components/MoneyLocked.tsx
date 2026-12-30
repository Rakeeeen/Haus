import React, { useEffect, useState } from 'react';
import { keysHere } from '@/data/deviceKey';
import { addThisDevice, openMoney, prepareChallenge } from '@/data/moneyLock';
import type { MoneyLock } from '@/domain/moneyLock';
import { useLockAction } from '@/shared/moneyLock/useLockAction';
import { Button } from '@/ui/Button';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { Spinner } from '@/ui/Spinner';
import { FINGERPRINT_ICON } from '@/ui/sketchIcons.data';
import { tr } from '@/lib/i18n';

/** What the money page shows while the lock is shut: the fingerprint, or making this device's key. */
export const MoneyLocked: React.FC<{ lock: MoneyLock }> = ({ lock }) => {
  const { busy, error, run } = useLockAction();
  /** Whether this device holds a key; null until it has been asked. */
  const [has, setHas] = useState<boolean | null>(null);
  const [asked, setAsked] = useState(false);

  useEffect(() => {
    void prepareChallenge().catch(() => {});
    void keysHere(lock.keys).then((ids) => setHas(ids.length > 0));
  }, [lock.keys]);

  const open = () => void run(async () => { if (!(await openMoney(lock, tr('open your money')))) setHas(false); });
  const register = () => void run(async () => { if ((await addThisDevice()) === 'pending') setAsked(true); });

  return (
    <div className="card max-w-md mx-auto flex flex-col items-center gap-4 p-8 text-center">
      <SketchSvg size={52}><Boil frames={FINGERPRINT_ICON.frames} paused={!busy} /></SketchSvg>
      <h2 className="text-[20px] font-black text-ink">{tr('Money is locked')}</h2>
      <p className="text-[14px] text-ink-mute">
        {asked ? tr('Now say yes from a device that can already open it: a card shows there, and in Settings → Account.')
          : has === false ? tr('This device has no key to your money yet.') : tr('Your fingerprint opens it, and Haus’s server checks it.')}
      </p>
      {error && <p role="alert" className="text-[14px] text-rust">{error}</p>}
      {!asked && has !== null && (
        <Button className="w-full" disabled={busy} onClick={has ? open : register}>
          {busy ? <Spinner /> : has ? tr('Open with fingerprint') : tr('Register this device')}
        </Button>
      )}
      {/* A passkey synced here may not be this device's after all: it can still be given one of its own. */}
      {!asked && has && error && <Button tone="ghost" size="sm" disabled={busy} onClick={register}>{tr('Register this device')}</Button>}
    </div>
  );
};
