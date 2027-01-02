import { useGuestValues } from '@/data/guestValues';
import { useEveryonesTaskTime } from '@/data/useEveryonesTaskTime';
import type { FocusCheckpoint, FocusLogEntry } from '@/domain/focus/session';
import { liveFocus } from '@/domain/focus/live';
import { todaysSessions } from '@/domain/focus/today';
import type { FocusDayStats } from '@/domain/focus/week';
import { countToday, lastDays } from '@/domain/guests/days';
import { DEFAULT_WATER_GOAL, WATER_GOAL_KEY } from '@/domain/water';
import { useSecond } from '@/ui/useSecond';

/** How many days back the bars on a guest's page go. */
const DAYS_SHOWN = 14;

/** Everything one guest's water and focus say right now, each figure live from their own values. */
export function useGuest(uid: string) {
  const useOwn = <T,>(key: string) => useGuestValues<T>([uid], key)[uid];
  const glasses = useOwn<number>('hydration_glasses');
  const goal = useOwn<number>(WATER_GOAL_KEY)?.value ?? DEFAULT_WATER_GOAL;
  const waterHistory = useOwn<Record<string, number>>('hydration_history')?.value ?? {};
  const timer = useOwn<FocusCheckpoint | null>('pomodoro_checkpoint');
  const log = useOwn<FocusLogEntry[]>('pomodoro_logs');
  const logs = log?.value ?? [];
  const focusHistory = useOwn<Record<string, FocusDayStats>>('pomodoro_history')?.value ?? {};
  const time = useEveryonesTaskTime().people.find((p) => p.key === uid)?.time ?? {};
  const now = useSecond();
  const today = new Date(now);

  const sessions = todaysSessions(logs, 0, today.toDateString());
  const minutes = sessions.reduce((sum, line) => sum + line.duration, 0);
  const drunk = countToday(glasses, today);
  return {
    now,
    // Not yet answered for: its place is held and nothing is said of it, rather than a zero that is about to change.
    loading: !timer || !glasses || !log,
    unreadable: !!timer?.failed, live: liveFocus(timer?.value, now), sessions, minutes, time, goal, glasses: drunk,
    waterDays: lastDays(waterHistory, glasses ? { value: Number(glasses.value) || 0, at: glasses.updatedAt } : null, DAYS_SHOWN, today),
    focusDays: lastDays(
      Object.fromEntries(Object.entries(focusHistory).map(([day, stats]) => [day, stats.minutes])),
      { value: minutes, at: today.toISOString() }, DAYS_SHOWN, today,
    ),
  };
}

export type GuestFigures = ReturnType<typeof useGuest>;
