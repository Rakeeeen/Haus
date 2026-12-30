import { useState } from 'react';
import { AppTooOld, Cancelled } from '@/data/deviceKey';
import { openMoney } from '@/data/moneyLock';
import { reportCrash } from '@/data/reportCrash';
import { lockState, type MoneyLock } from '@/domain/moneyLock';
import { tr } from '@/lib/i18n';

/** One thing done to the money's lock at a time: whether it is under way, and what to say if it failed. */
export function useLockAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (step: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await step();
    } catch (failure) {
      console.warn('Money lock:', failure);
      // Told in its own words, a refusal too: «it didn’t work» with no reason can't be mended.
      const why = failure instanceof Error ? failure.message : String(failure);
      reportCrash(new Error(failure instanceof Cancelled ? `the device refused: ${why}` : why), 'Money lock');
      setError(failure instanceof AppTooOld ? tr('Update the Haus app to open your money here.') : tr('That didn’t work. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  return { busy, error, run };
}

/** What needs only an open session (saying no to a new device): the fingerprint first, if it is shut. */
export async function openThen(lock: MoneyLock, act: () => Promise<unknown>): Promise<void> {
  if (lockState(lock) === 'locked' && !(await openMoney(lock, tr('open your money')))) throw new Error('No key here');
  await act();
}
