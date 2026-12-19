import { useHubTaskStatuses } from '@/data/useHubTaskStatuses';
import { usePreference } from '@/data/usePreference';
import { useWhoseTasks } from '@/data/useWhoseTasks';
import { singleDayOf } from '@/domain/work/blocks';
import { addDays, dayKey, filterTasks, sortTasks, type DayFilter } from '@/domain/work/tasks';
import type { Task } from '@/domain/work/types';
import { forMeOf, validWhose } from '@/domain/work/whose';
import { isDay, oneOf } from '@/lib/useStoredState';
import { useDayBlocks } from '@/shared/work/useDayBlocks';

export type DayChoice = 'all' | 'today' | 'tomorrow' | 'overdue' | 'pick';
const DAY_CHOICES: readonly DayChoice[] = ['all', 'today', 'tomorrow', 'overdue', 'pick'];

/**
 * The tasks the Tasks page lists, in its order: its own filters (whose, which day, which statuses; kept with the account),
 * and for one day's list the order of that day's calendar blocks (the owner's). The Focus page offers the same list.
 * `whoseChoices`, where the screen has them, drop a remembered person who is no longer on offer.
 */
export function useHubTasks(tasks: readonly Task[], me: string, isOwner: boolean, whoseChoices?: ReadonlyArray<{ value: string }>) {
  const [storedWhose, setWhose] = useWhoseTasks();
  const whose = whoseChoices ? validWhose(storedWhose, whoseChoices) : storedWhose;
  // "Today" is remembered as "Today", not as one date.
  const [dayChoice, setDayChoice] = usePreference<DayChoice>('work_hub_day', 'all', oneOf(DAY_CHOICES));
  const [picked, setPicked] = usePreference('work_hub_picked_day', dayKey(new Date()), isDay);
  const [statuses, setStatuses] = useHubTaskStatuses();
  // "Today" and "Tomorrow" are worked out as the page draws, so they follow the real date.
  const day: DayFilter = dayChoice === 'pick' ? { kind: 'day', day: picked }
    : dayChoice === 'tomorrow' ? { kind: 'day', day: addDays(dayKey(new Date()), 1) } : { kind: dayChoice };
  const forMe = forMeOf(whose, me);
  const dayBlocks = useDayBlocks(isOwner, singleDayOf(day));
  const sorted = sortTasks(filterTasks(tasks, { day, statuses, forMe }));
  return {
    list: dayBlocks?.order(sorted) ?? sorted,
    dayBlocks, day, forMe, whose, setWhose, dayChoice, setDayChoice, picked, setPicked, statuses, setStatuses,
  };
}
