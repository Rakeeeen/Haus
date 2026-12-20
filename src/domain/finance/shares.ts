/** One movement split across several buckets: how much each takes. */

const cents = (n: number) => Math.round(n * 100) / 100;

/**
 * `total` divided over the picked buckets. A bucket given a figure takes it; those left empty share what remains equally (to
 * the cent). `left` is what no bucket takes (it stays free), below zero when the figures add up to more than there is.
 */
export function shareOut(total: number, picked: readonly string[], given: Readonly<Record<string, number | undefined>>): { shares: Record<string, number>; left: number } {
  const open = picked.filter((id) => given[id] === undefined);
  const taken = picked.reduce((sum, id) => sum + (given[id] ?? 0), 0);
  const rest = Math.max(0, Math.round((total - taken) * 100));
  const each = open.length ? Math.floor(rest / open.length) : 0;
  const spare = rest - each * open.length;
  const shares = Object.fromEntries(picked.map((id) => {
    const i = open.indexOf(id);
    return [id, i === -1 ? cents(given[id]!) : (each + (i < spare ? 1 : 0)) / 100];
  }));
  return { shares, left: cents(total - Object.values(shares).reduce((sum, n) => sum + n, 0)) };
}

/** The log lines a movement makes: one for each bucket's part and one for what none covers, else the one movement. */
export function logParts(move: { shares?: Record<string, number>; bucket: string | null }, total: number): { bucket: string | null; amount: number }[] {
  if (!move.shares) return [{ bucket: move.bucket, amount: total }];
  const parts = Object.entries(move.shares).filter(([, amount]) => amount > 0).map(([bucket, amount]) => ({ bucket, amount }));
  const free = cents(total - parts.reduce((sum, p) => sum + p.amount, 0));
  return free > 0 ? [...parts, { bucket: null, amount: free }] : parts;
}
