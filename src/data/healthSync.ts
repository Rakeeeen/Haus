import { auth } from '@/data/firebase';

/** The Worker's address (worker/README.md); without it there is nothing to ask. */
const WORKER_URL = import.meta.env.VITE_WORKER_URL as string | undefined;

export const canPullWatch = !!WORKER_URL;

/**
 * Asks the Worker to bring everything from Google Health now; what it finds arrives through `health_watch` like any other
 * reading. Only what the phone has already had from the band is there to bring.
 */
export async function pullWatch(): Promise<void> {
  const token = await auth.currentUser?.getIdToken();
  if (!WORKER_URL || !token) throw new Error('Not signed in to ask');
  const response = await fetch(`${WORKER_URL.replace(/\/+$/, '')}/health/sync`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error(`The watch could not be asked: ${response.status}`);
}
