import { useEffect, useMemo, useState } from 'react';
import { documentId, query, where } from 'firebase/firestore';
import { scopedDoc } from '@/data/dataScope';
import { watchQuery } from '@/data/sharedDoc';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { mergeLogs, OLD_LOG_DOC, yearOfLogDocs } from '@/domain/finance/logBook';
import type { FinanceLog } from '@/domain/finance/types';

/** The money log, newest first: the old document and this year's months, live. */
export function useFinanceLogs(): FinanceLog[] {
  const [old] = useFirebaseSync<FinanceLog[]>(OLD_LOG_DOC, []);
  const [months, setMonths] = useState<FinanceLog[][]>([]);
  const [from, to] = yearOfLogDocs();

  useEffect(() => {
    const ref = scopedDoc(OLD_LOG_DOC);
    if (!ref) return undefined;
    return watchQuery(
      `${ref.parent.path}:${from}`,
      query(ref.parent, where(documentId(), '>=', from), where(documentId(), '<=', to)),
      (snap) => setMonths(snap.docs.map((d) => (d.data().value ?? []) as FinanceLog[])),
      (error) => console.warn('Money log listen error:', error),
    );
  }, [from, to]);

  return useMemo(() => mergeLogs(old ?? [], months), [old, months]);
}
