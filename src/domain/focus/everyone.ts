import type { TaskTime } from '@/domain/focus/taskTime';

/** One person's focus time on tasks. */
export interface PersonTime { key: string; name: string; time: TaskTime }

/** What one person put into some tasks. */
export interface PersonShare { key: string; name: string; minutes: number; sessions: number }

/** Several people's time on tasks, added up task by task and day by day. */
export function mergeTaskTime(all: ReadonlyArray<TaskTime>): TaskTime {
  const sum: TaskTime = {};
  for (const one of all) {
    for (const [taskId, spent] of Object.entries(one)) {
      const before = sum[taskId] ?? { minutes: 0, sessions: 0 };
      const days = { ...before.days };
      for (const [day, minutes] of Object.entries(spent.days ?? {})) days[day] = (days[day] ?? 0) + minutes;
      sum[taskId] = { minutes: before.minutes + spent.minutes, sessions: before.sessions + spent.sessions, days };
    }
  }
  return sum;
}

/** Who has focused on any of these tasks, and for how long: the most first. */
export function sharesOn(people: ReadonlyArray<PersonTime>, taskIds: ReadonlyArray<string>): PersonShare[] {
  return people
    .map(({ key, name, time }) => taskIds.reduce(
      (share, id) => ({ ...share, minutes: share.minutes + (time[id]?.minutes ?? 0), sessions: share.sessions + (time[id]?.sessions ?? 0) }),
      { key, name, minutes: 0, sessions: 0 },
    ))
    .filter((share) => share.sessions > 0)
    .sort((a, b) => b.minutes - a.minutes);
}
