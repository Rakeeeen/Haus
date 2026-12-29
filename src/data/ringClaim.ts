import { updateValuesTogether } from '@/data/valuesTransaction';
import { takeRing, type Rings } from '@/domain/rings';

const KEY = 'notice_rings';
const DEVICE = 'haus_device';

/** A name of this device's own, made once. */
function deviceId(): string {
  try {
    const known = localStorage.getItem(DEVICE);
    if (known) return known;
    const made = crypto.randomUUID();
    localStorage.setItem(DEVICE, made);
    return made;
  } catch {
    return 'unknown';
  }
}

/**
 * Whether this device is the one to sound for `key`. Without an answer from the server (no network) it is: hearing it
 * twice is better than not at all.
 */
export async function claimRing(key: string): Promise<boolean> {
  const device = deviceId();
  try {
    return await updateValuesTogether([KEY], (saved) => {
      const next = takeRing((saved[KEY] as Rings) ?? {}, key, device);
      return next && { [KEY]: next };
    });
  } catch (error) {
    console.warn('Could not ask which device rings:', error);
    return true;
  }
}
