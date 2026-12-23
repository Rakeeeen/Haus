import { useCallback, useMemo } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { NO_CALENDAR, NO_LINKS, toCalendar, toLinks, withTaskBlock, type BlockLinks, type CalendarBlock, type CalendarBlocks } from '@/domain/work/blocks';

/**
 * The calendar's blocks (written by the Worker, only read here) and which block each task is in. Both live in the owner's own
 * values, so a guest never reads them: pass `enabled: false` and nothing is asked of Firestore.
 */
export function useBlocks(enabled: boolean) {
  const [storedCalendar] = useFirebaseSync<CalendarBlocks>('calendar_blocks', NO_CALENDAR, enabled);
  const [storedLinks, setLinks, ready] = useFirebaseSync<BlockLinks>('block_links', NO_LINKS, enabled);
  const calendar = useMemo(() => toCalendar(enabled ? storedCalendar : NO_CALENDAR), [enabled, storedCalendar]);
  const links = useMemo(() => toLinks(enabled ? storedLinks : NO_LINKS), [enabled, storedLinks]);

  const setTaskBlock = useCallback(async (taskId: string, block: CalendarBlock | null) => {
    if (enabled) await setLinks((current) => withTaskBlock(toLinks(current), taskId, block));
  }, [enabled, setLinks]);

  /** `ready` is false until the saved links have arrived: nothing should be changed before that. */
  return { calendar, links, ready, setTaskBlock };
}
