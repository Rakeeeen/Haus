import { useState } from 'react';
import type { BucketInfo } from '@/domain/finance/buckets';
import type { Debt } from '@/domain/finance/types';
import type { MoveDraft } from '@/features/finance/components/useMoveForm';

/**
 * Which of the Finance screen's dialogs is open, and what each was opened on. A closing dialog keeps what it showed, so
 * it doesn't empty while it fades.
 */
export function useFinanceSheets() {
  const [move, setMove] = useState<{ open: boolean; draft: MoveDraft }>({ open: false, draft: { type: 'deposit', bank: null } });
  const [split, setSplit] = useState<{ open: boolean; mode: 'income' | 'assign' }>({ open: false, mode: 'income' });
  const [thndrOpen, setThndrOpen] = useState(false);
  const [bucket, setBucket] = useState<{ open: boolean; bucket: BucketInfo | null }>({ open: false, bucket: null });
  const [debt, setDebt] = useState<{ open: boolean; debt: Debt | null; type: Debt['type'] }>({ open: false, debt: null, type: 'owed_to_me' });

  return {
    move, split, thndrOpen, bucket, debt,
    openMove: (draft: MoveDraft) => setMove({ open: true, draft }),
    openSplit: (mode: 'income' | 'assign') => setSplit({ open: true, mode }),
    openThndr: () => setThndrOpen(true),
    openBucket: (of: BucketInfo | null) => setBucket({ open: true, bucket: of }),
    editDebt: (of: Debt) => setDebt({ open: true, debt: of, type: of.type }),
    addDebt: (type: Debt['type']) => setDebt({ open: true, debt: null, type }),
    closeMove: () => setMove((m) => ({ ...m, open: false })),
    closeSplit: () => setSplit((m) => ({ ...m, open: false })),
    closeThndr: () => setThndrOpen(false),
    closeBucket: () => setBucket((m) => ({ ...m, open: false })),
    closeDebt: () => setDebt((m) => ({ ...m, open: false })),
  };
}
