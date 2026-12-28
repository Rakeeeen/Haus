import { useBlocks } from '@/data/useBlocks';
import type { Viewer } from '@/domain/access';
import { blockNow } from '@/domain/dayLine';
import { WATER_GOAL } from '@/domain/water';
import { useGreeting } from '@/features/home/useGreeting';
import type { HomeData } from '@/features/home/useHomeData';

/** The header's line, from how the day stands. */
export function useHomeGreeting({ isOwner, tasks, focus, water, times }: HomeData, viewer: Viewer, now: Date) {
  const { calendar } = useBlocks(isOwner);
  // Until the tasks have arrived there is nothing true to say about them: the plain greeting stands.
  const facts = tasks.work?.ready
    ? { ...tasks.progress, focusMinutes: focus.minutes, glasses: water.glasses, goal: WATER_GOAL, block: blockNow(calendar.blocks, now) }
    : null;
  return useGreeting({ isOwner, guestFirstName: viewer.firstName, chosenName: viewer.chosenName, now, times, facts });
}
