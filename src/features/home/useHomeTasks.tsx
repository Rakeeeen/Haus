import { useMemo } from 'react';
import { useWhoseTasks } from '@/data/useWhoseTasks';
import { useWorkOptional } from '@/data/useWork';
import { forMeOf } from '@/domain/work/whose';
import { dayKey, filterTasks, homeStatuses, sortTasks } from '@/domain/work/tasks';
import { useHubTaskStatuses } from '@/data/useHubTaskStatuses';
import { oldestCarried, taskProgress } from '@/domain/work/progress';
import { useCheer } from '@/features/home/useCheer';
import { cheerMoment } from '@/domain/work/cheers';
import { useTaskMenu } from '@/shared/work/useTaskMenu';
import { useDayBlocks } from '@/shared/work/useDayBlocks';

/** The tasks Home's card lists today, and what goes with them. */
export function useHomeTasks(now: Date) {
  const work = useWorkOptional();
  // Whose tasks the card lists is chosen on the Tasks pages (one remembered choice); the card just follows it.
  const [whose] = useWhoseTasks();
  // Which statuses it lists follows the Tasks page's Status filter too.
  const [chosenStatuses] = useHubTaskStatuses();
  // "Today" is the device's calendar day. The list is worked out again when the data or the choice changes — and when the day
  // turns (a tab left open overnight, or a phone resuming the next morning), which it used to miss: it kept yesterday's list
  // until Home was opened afresh.
  const today = dayKey(now);
  const sorted = useMemo(
    () => (work ? sortTasks(filterTasks(work.tasks, { day: { kind: 'today' }, statuses: homeStatuses(chosenStatuses), forMe: forMeOf(whose, work.me) }, now)) : []),
    // `now` itself changes every minute; only the day matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [work, whose, chosenStatuses, today],
  );
  // Hamed's own: today's tasks in the order of their calendar blocks.
  const dayBlocks = useDayBlocks(work?.role === 'owner', today);
  const dueToday = useMemo(() => dayBlocks?.order(sorted) ?? sorted, [dayBlocks, sorted]);
  // The dots under the counter, the old task shown when today is clear, and the line said when nothing at all is left.
  const forMe = work ? forMeOf(whose, work.me) : undefined;
  const statuses = homeStatuses(chosenStatuses);
  const progress = useMemo(() => taskProgress(work?.tasks ?? [], forMe, now, statuses), [work, forMe, statuses, today]);  // eslint-disable-line react-hooks/exhaustive-deps
  const oldTask = useMemo(() => (dueToday.length === 0 ? oldestCarried(work?.tasks ?? [], forMe, now, statuses) : null), [work, forMe, statuses, dueToday, today]);  // eslint-disable-line react-hooks/exhaustive-deps
  const cheer = useCheer(work?.ready ? dueToday.length === 0 && oldTask === null : null, cheerMoment(work?.tasks ?? [], forMe, now));
  const { onContextMenu: onTaskMenu, menu: taskMenu } = useTaskMenu(work);
  const projectName = (id: string | null) => work?.projects.find((p) => p.id === id)?.name ?? null;

  return { work, dueToday, blockOf: dayBlocks?.placeOf, progress, oldTask, cheer, onTaskMenu, taskMenu, projectName };
}
