import { auth } from '@/data/firebase';
import type { GoldPrices } from '@/domain/finance/insights';

const WORKER_URL = import.meta.env.VITE_WORKER_URL as string | undefined;
const TIMEOUT_MS = 10_000;

/**
 * Today's gold spot prices per gram in EGP, asked of the Worker (it holds goldapi's key). Throws when there are none to
 * be had — callers keep the prices they already have.
 */
export async function fetchGoldPrices(): Promise<GoldPrices> {
  const token = await auth.currentUser?.getIdToken();
  if (!WORKER_URL || !token) throw new Error('No Worker to ask');
  const response = await fetch(`${WORKER_URL.replace(/\/+$/, '')}/gold`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Gold price ${response.status}`);
  return await response.json() as GoldPrices;
}
