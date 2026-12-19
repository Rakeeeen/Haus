import { useEffect, useState } from 'react';
import { extraClocksFor, type WorldClockId } from '@/domain/clock';
import { emailHash } from '@/lib/hashText';

/** Clocks given to one person: matched on the hash of their email, worked out once. */
export function useExtraClocks(email: string | null | undefined): WorldClockId[] {
  const [clocks, setClocks] = useState<WorldClockId[]>([]);
  useEffect(() => {
    let current = true;
    void emailHash(email).then((hash) => { if (current) setClocks(extraClocksFor(hash)); });
    return () => { current = false; };
  }, [email]);
  return clocks;
}
