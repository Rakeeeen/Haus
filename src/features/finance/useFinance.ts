import { useEffect, useMemo } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { useFinanceLogs } from '@/data/useFinanceLogs';
import { toCents } from '@/domain/finance/money';
import { EMPTY_BANKS, EMPTY_BUCKETS, MONTHLY_SALARY_EGP } from '@/domain/finance/defaults';
import { DEFAULT_BUCKET_LIST, type BucketInfo } from '@/domain/finance/buckets';
import type {
  FinanceBanks, FinanceBuckets,
  GoldAsset, Subscription, Debt, ThndrEntry,
} from '@/domain/finance/types';

export function useFinance() {
  const [savedBanks] = useFirebaseSync<FinanceBanks>('finance_banks', EMPTY_BANKS);
  const [buckets, setBuckets, bucketsReady] = useFirebaseSync<FinanceBuckets>('finance_buckets', EMPTY_BUCKETS);
  // The buckets themselves (name, drawing, order): Hamed adds, renames and removes them. Their balances stay in `finance_buckets`.
  const [bucketList, setBucketList, bucketListReady] = useFirebaseSync<BucketInfo[]>('finance_bucket_list', DEFAULT_BUCKET_LIST);
  const [gold, setGold] = useFirebaseSync<GoldAsset[]>('finance_gold', []);
  const [subscriptions, setSubscriptions] = useFirebaseSync<Subscription[]>('finance_subscriptions', []);
  const [thndr, setThndr] = useFirebaseSync<ThndrEntry[]>('finance_thndr', []);
  const [debts, setDebts] = useFirebaseSync<Debt[]>('finance_debts', []);
  const logs = useFinanceLogs();
  // Hamed's monthly salary, set from the Payit tab when it changes (the MCP server reads it too); until then, the default.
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

  // Balances are changed by amounts (data/moneyWrite), which leaves fractions of a piastre behind: read to the piastre.
  const banks = useMemo(() => ({ ...EMPTY_BANKS, ...toCents(savedBanks) }), [savedBanks]);
  const shownBuckets = useMemo(() => toCents(buckets), [buckets]);

  return {
    banks,
    buckets: shownBuckets,
    setBuckets,
    bucketList: bucketList ?? DEFAULT_BUCKET_LIST,
    setBucketList,
    salary,
    setSalary,
    gold,
    setGold,
    subscriptions,
    setSubscriptions,
    thndr,
    setThndr,
    debts,
    setDebts,
    logs,
  };
}
