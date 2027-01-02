import { useMemo } from 'react';
import { isOwnerScope } from '@/data/dataScope';
import { useGuestValues } from '@/data/guestValues';
import { useTaskFocusTime } from '@/data/useFocusRecord';
import { useGuests } from '@/data/useMembers';
import { mergeTaskTime, type PersonTime } from '@/domain/focus/everyone';
import type { TaskTime } from '@/domain/focus/taskTime';
import { tr } from '@/lib/i18n';

/**
 * The focus spent on tasks, as this person may see it: Hamed sees everyone's, each apart and added up; a guest their own.
 */
export function useEveryonesTaskTime(): { total: TaskTime; people: PersonTime[] } {
  const mine = useTaskFocusTime();
  const { guests } = useGuests(isOwnerScope());
  const signedIn = useMemo(() => guests.flatMap((g) => (g.uid ? [{ uid: g.uid, name: g.name || g.email }] : [])), [guests]);
  const theirs = useGuestValues<TaskTime>(signedIn.map((g) => g.uid), 'focus_task_time');
  return useMemo(() => {
    const people = [{ key: 'me', name: tr('You'), time: mine }, ...signedIn.map((g) => ({ key: g.uid, name: g.name, time: theirs[g.uid]?.value ?? {} }))];
    return { people, total: mergeTaskTime(people.map((p) => p.time)) };
  }, [mine, signedIn, theirs]);
}
