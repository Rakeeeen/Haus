import { useEffect, useMemo, useState } from 'react';
import { useBlocks } from '@/data/useBlocks';
import { blocksOn, orderByBlock, placeTask, type BlockPlace } from '@/domain/work/blocks';
import type { Task } from '@/domain/work/types';

/** One day's blocks, ready for a list of that day's tasks: their order, and where each one falls. */
export interface DayBlocks {
  order: (tasks: readonly Task[]) => Task[];
  placeOf: (task: Task) => BlockPlace | null;
}

/** The time, renewed each minute, so "Now" moves on by itself. */
function useMinute(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

/**
 * The blocks of `day` ("YYYY-MM-DD"), for the owner. Undefined — lists stay as they are — for a guest, for a list that is
 * not of one day, and while nothing is known about that day.
 */
export function useDayBlocks(isOwner: boolean, day: string | null): DayBlocks | undefined {
  const { calendar, links } = useBlocks(isOwner);
  const now = useMinute();
  return useMemo(() => {
    const blocks = isOwner && day ? blocksOn(calendar.blocks, day) : [];
    if (!day || !blocks.length) return undefined;
    return {
      order: (tasks) => orderByBlock(tasks, day, blocks, links),
      placeOf: (task) => placeTask(task, day, blocks, links, now),
    };
  }, [isOwner, day, calendar, links, now]);
}
