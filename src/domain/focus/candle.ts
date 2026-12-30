/**
 * Where Focus's candle stands (SPEC 6.18). It burns down over the session. In overtime it gathers itself back up, unlit,
 * and once whole it burns again, over and over. A break gathers it too.
 */
export interface Candle {
  /** How much of its wax stands, 0–1. */
  wax: number;
  lit: boolean;
  /** Wax climbing back into it. */
  gathering: boolean;
}

/** How long overtime takes to rebuild it: a fifth of the session, between one minute and five. */
export const gatherSeconds = (total: number): number => Math.min(300, Math.max(60, total / 5));

const within = (n: number) => Math.min(1, Math.max(0, n));

export function candleAt({ elapsed, total, mode, running, overtime }: {
  /** Seconds into the stretch, past its end in overtime. */
  elapsed: number;
  total: number;
  mode: 'focus' | 'break';
  running: boolean;
  overtime: boolean;
}): Candle {
  if (total <= 0) return { wax: 1, lit: false, gathering: false };
  if (mode === 'break') return { wax: within(elapsed / total), lit: false, gathering: running };
  if (!overtime) return { wax: within(1 - elapsed / total), lit: running, gathering: false };
  const gather = gatherSeconds(total);
  const into = Math.max(0, elapsed - total) % (gather + total);
  return into < gather
    ? { wax: into / gather, lit: false, gathering: running }
    : { wax: within(1 - (into - gather) / total), lit: running, gathering: false };
}
