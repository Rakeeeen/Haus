import { runTransaction } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { scopedDoc, writeStored } from '@/data/dataScope';

/**
 * Changes several synced values in one step, from what the server holds at that moment: `compute` gets each key's saved value
 * (undefined if never saved) and returns what to write, or null for nothing. If two devices try at once, the second one is
 * run again on the first one's result — which is what makes "once only" work across devices.
 *
 * It needs the network: offline it fails, and the caller tries again later. Resolves to whether anything was written.
 */
export async function updateValuesTogether(
  keys: string[],
  compute: (saved: Record<string, unknown>) => Record<string, unknown> | null,
): Promise<boolean> {
  const refs = keys.map((key) => scopedDoc(key));
  if (refs.some((ref) => !ref)) return false;
  const at = new Date().toISOString();
  const written = await runTransaction(db, async (tx) => {
    const saved: Record<string, unknown> = {};
    for (let i = 0; i < keys.length; i++) saved[keys[i]] = (await tx.get(refs[i]!)).data()?.value;
    const changes = compute(saved);
    if (changes) Object.entries(changes).forEach(([key, value]) => tx.set(scopedDoc(key)!, { value, updatedAt: at }));
    return changes;
  });
  if (!written) return false;
  Object.entries(written).forEach(([key, value]) => writeStored(key, value, at));
  return true;
}
