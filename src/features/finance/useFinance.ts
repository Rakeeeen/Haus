import { useEffect } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { EMPTY_BANKS, EMPTY_BUCKETS, MONTHLY_SALARY_EGP } from '@/domain/finance/defaults';
import type { Percentages } from '@/domain/finance/split';
import { DEFAULT_BUCKET_LIST, type BucketInfo } from '@/domain/finance/buckets';
import type {
  FinanceBanks, FinanceBuckets,
  GoldAsset, Subscription, FinanceLog, Debt, ThndrEntry, ThndrFlow,
} from '@/domain/finance/types';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

export function useFinance() {
  const [banks, setBanks] = useFirebaseSync<FinanceBanks>('finance_banks', EMPTY_BANKS);
  const [buckets, setBuckets, bucketsReady] = useFirebaseSync<FinanceBuckets>('finance_buckets', EMPTY_BUCKETS);
  // The buckets themselves (name, drawing, order): Hamed adds, renames and removes them. Their balances stay in `finance_buckets`.
  const [bucketList, setBucketList, bucketListReady] = useFirebaseSync<BucketInfo[]>('finance_bucket_list', DEFAULT_BUCKET_LIST);
  const [gold, setGold] = useFirebaseSync<GoldAsset[]>('finance_gold', []);
  const [subscriptions, setSubscriptionsSynced] = useFirebaseSync<Subscription[]>('finance_subscriptions', []);
  const [thndr, setThndr] = useFirebaseSync<ThndrEntry[]>('finance_thndr', []);
  // Money the user put into / took out of Thndr — kept apart from the readings so a deposit never looks like a gain.
  const [thndrFlows] = useFirebaseSync<ThndrFlow[]>('finance_thndr_flows', []);
  const [debts, setDebts] = useFirebaseSync<Debt[]>('finance_debts', []);
  const [logs, setLogs] = useFirebaseSync<FinanceLog[]>('finance_logs', []);
  // How the last income was split (each bucket's share, in percent) — the next one starts from it.
  const [splitTemplate, setSplitTemplate] = useFirebaseSync<Percentages>('finance_split_template', {});
  // Hamed's monthly salary, set from the Payit tab when it changes (the bot's report reads it too); until then, the default.
  const [salary, setSalary] = useFirebaseSync<number>('finance_salary', MONTHLY_SALARY_EGP);

  // A balance kept for a bucket that is no longer in the list (an old one, e.g. Mariam) would still count against the free
  // money: strip just that stray key, keeping every real balance intact. This used to reset the WHOLE record the moment any
  // one unrecognized key showed up, which would have zeroed every other bucket's real balance along with it.
  useEffect(() => {
    // Only on what the server holds, for both: this is a write the app makes by itself, and a bucket just added on another
    // device must not lose its balance to a list that hasn't caught up.
    if (!bucketsReady || !bucketListReady || !buckets || !bucketList) return;
    const valid = new Set(bucketList.map((bucket) => bucket.id));
    const staleKeys = Object.keys(buckets).filter((key) => !valid.has(key));
    if (staleKeys.length === 0) return;
    setBuckets((current) => {
      const cleaned: FinanceBuckets = { ...current };
      for (const key of staleKeys) delete cleaned[key];
      return cleaned;
    });
  }, [buckets, setBuckets, bucketsReady, bucketList, bucketListReady]);

  // The reminder bot keeps its own copy of the list (in memory and in a file), so every edit is
  // pushed to it straight away. Best-effort — the bot is optional and often off, so a failed push is
  // ignored, and nothing is pushed on load.
  const setSubscriptions = async (next: Subscription[]) => {
    await setSubscriptionsSynced(next);
    fetch(`${BACKEND_URL}/api/subscriptions/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    }).catch(() => {});
  };

  // Functional updates, so two changes in a row build on each other instead of on a stale render.
  const updateBankBalance = (bankKey: keyof FinanceBanks, amount: number) =>
    setBanks((current) => ({ ...current, [bankKey]: amount }));

  const updateBucketBalance = (bucketKey: string, amount: number) =>
    setBuckets((current) => ({ ...current, [bucketKey]: amount }));

  const removeLog = (id: string) => setLogs((current) => (current || []).filter((log) => log.id !== id));

  const addLog = (entry: Omit<FinanceLog, 'id' | 'timestamp'>) => {
    const log: FinanceLog = { ...entry, id: crypto.randomUUID(), timestamp: new Date().toISOString() };
    return setLogs((current) => [log, ...(current || [])]);
  };

  return {
    banks,
    setBanks,
    buckets,
    setBuckets,
    bucketList: bucketList ?? DEFAULT_BUCKET_LIST,
    setBucketList,
    splitTemplate,
    setSplitTemplate,
    salary,
    setSalary,
    gold,
    setGold,
    subscriptions,
    setSubscriptions,
    thndr,
    setThndr,
    thndrFlows,
    debts,
    setDebts,
    updateBankBalance,
    updateBucketBalance,
    logs,
    setLogs,
    addLog,
    removeLog,
  };
}
