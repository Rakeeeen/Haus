import { useFirebaseSync } from '@/data/useFirebaseSync';
import { usePrayer } from '@/data/usePrayer';
import type { Viewer } from '@/domain/access';
import { getClockParts, HOME_TIME_ZONE } from '@/domain/clock';
import { useDailySnapshot } from '@/features/home/useDailySnapshot';
import { useHomeFocus } from '@/features/home/useHomeFocus';
import { useHomeFocusCard } from '@/features/home/useHomeFocusCard';
import { useHomeHealth } from '@/features/home/useHomeHealth';
import { useHomeTasks } from '@/features/home/useHomeTasks';
import { useHomeWater } from '@/features/home/useHomeWater';

/** Everything Home's sections show, gathered for whoever is looking. */
export function useHomeData(viewer: Viewer, now: Date) {
  const isOwner = viewer.role === 'owner';
  const role = isOwner ? 'owner' as const : 'guest' as const;
  const tasks = useHomeTasks(now);
  const [banks] = useFirebaseSync<Record<string, number>>('finance_banks', {});
  const focus = useHomeFocus();
  const { times } = usePrayer();
  const water = useHomeWater(role, times, now);
  const health = useHomeHealth(isOwner, now, water.glasses);
  const { dailyHistory } = useDailySnapshot(water, focus.minutes);
  const focusCard = useHomeFocusCard(focus, role, times, now);
  return {
    isOwner, tasks, focus, times, water, health, dailyHistory, focusCard,
    totalPhysical: Object.values(banks).reduce((sum, balance) => sum + (Number(balance) || 0), 0),
    clock: getClockParts(HOME_TIME_ZONE, now),
  };
}

export type HomeData = ReturnType<typeof useHomeData>;
