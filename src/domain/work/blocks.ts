import rules from '@/constants/dayRules.json';
/**
 * Time blocks: when in the day a task is meant to be done. The blocks come from Hamed's calendar (the Worker reads them into
 * `dashboard/calendar_blocks`); which block a task is in is chosen on the task (`dashboard/block_links`). Both are the
 * owner's alone, and nothing about blocks is written on a task itself (guests can read those).
 *
 * A task is linked to one block of one day — that very entry of the calendar, not every block with its name: two blocks
 * called the same on two days (or twice in one day) are different blocks. A block's day starts at 04:00, like the
 * calendar's own: sleep that runs past midnight, or a block at 2 AM, belongs to the day before.
 */
import { byLang } from '@/lib/i18n';
import { dayKey, type DayFilter } from '@/domain/work/tasks';
import type { Task } from '@/domain/work/types';

export interface CalendarBlock {
  id: string;
  title: string;
  /** ISO times with their offset. */
  start: string;
  end: string;
}

export interface CalendarBlocks {
  blocks: CalendarBlock[];
  /** When the calendar was last read (the Worker refreshes it at least hourly), or null before the first read. */
  fetchedAt: string | null;
}

/** The block a task was put in: the calendar entry, with its day and name as they were when chosen. */
export interface TaskBlock {
  id: string;
  day: string;
  title: string;
}

export interface BlockLinks {
  tasks: Record<string, TaskBlock>;
}

export type BlockState = 'now' | 'upcoming' | 'past' | 'off';

/** Where a task falls on one day: `off` is a task whose chosen block is no longer in that day's calendar. */
export interface BlockPlace {
  name: string;
  block: CalendarBlock | null;
  state: BlockState;
  /** While it runs: how much of the block has gone by, from 0 to 1. */
  progress?: number;
}

export const NO_CALENDAR: CalendarBlocks = { blocks: [], fetchedAt: null };
export const NO_LINKS: BlockLinks = { tasks: {} };

const DAY_STARTS_AT_HOUR: number = rules.calendarDayStartsAtHour;
const HOUR_MS = 3_600_000;
/** The Worker writes at least once an hour; past this, something is stopping it. */
const STALE_AFTER_MS = 3 * HOUR_MS;
/** A link is forgotten this long after its day, so the saved value stays small. */
const KEEP_LINKS_DAYS = 30;

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const isTaskBlock = (value: unknown): value is TaskBlock => {
  const link = value as Partial<TaskBlock> | null;
  return typeof link?.id === 'string' && typeof link.day === 'string' && typeof link.title === 'string';
};

/** The stored values as they should be shaped, whatever is (or is not) there yet. */
export const toCalendar = (value: Partial<CalendarBlocks> | null | undefined): CalendarBlocks => ({ blocks: Array.isArray(value?.blocks) ? value.blocks : [], fetchedAt: value?.fetchedAt ?? null });
export const toLinks = (value: { tasks?: Record<string, unknown> } | null | undefined): BlockLinks => ({
  tasks: Object.fromEntries(Object.entries(value?.tasks ?? {}).filter((entry): entry is [string, TaskBlock] => isTaskBlock(entry[1]))),
});

/** The day a block belongs to: its own date, or the one before when it starts before 04:00. */
export const blockDayKey = (block: Pick<CalendarBlock, 'start'>): string => dayKey(new Date(Date.parse(block.start) - DAY_STARTS_AT_HOUR * HOUR_MS));

/** One day's blocks, in order. */
export const blocksOn = (blocks: readonly CalendarBlock[], day: string): CalendarBlock[] =>
  blocks.filter((b) => blockDayKey(b) === day).sort((a, b) => Date.parse(a.start) - Date.parse(b.start));

/** The day whose blocks a task is given from: today, or the day it starts when that is still ahead. */
export const blockPickingDay = (date: string | null, now: Date = new Date()): string => {
  const today = dayKey(now);
  return date && date > today ? date : today;
};

/**
 * The calendar entry a link points at, among that day's blocks. An entry that was deleted and made again has a new id: it is
 * still found when exactly one block of the day has its name.
 */
export function findBlock(link: TaskBlock, day: readonly CalendarBlock[]): CalendarBlock | null {
  const byId = day.find((b) => b.id === link.id);
  if (byId) return byId;
  const named = day.filter((b) => sameName(b.title, link.title));
  return named.length === 1 ? named[0] : null;
}

const stateOf = (block: CalendarBlock, now: Date): BlockState => {
  if (now.getTime() >= Date.parse(block.end)) return 'past';
  return now.getTime() >= Date.parse(block.start) ? 'now' : 'upcoming';
};

/**
 * Where `task` falls on `dayShown`, whose blocks are `blocks` (from `blocksOn`). Null when the task was given no block of
 * that day, or nothing is known about the day.
 */
export function placeTask(task: Pick<Task, 'id'>, dayShown: string, blocks: readonly CalendarBlock[], links: BlockLinks, now: Date = new Date()): BlockPlace | null {
  const link = links.tasks[task.id];
  if (!link || link.day !== dayShown || !blocks.length) return null;
  const block = findBlock(link, blocks);
  if (!block) return { name: link.title, block: null, state: 'off' };
  const state = stateOf(block, now);
  const start = Date.parse(block.start);
  return { name: block.title, block, state, ...(state === 'now' ? { progress: (now.getTime() - start) / (Date.parse(block.end) - start) } : {}) };
}

/** The tasks in the order of their blocks; those with none that day come after. Within one block the given order stays. */
export function orderByBlock<T extends Pick<Task, 'id'>>(tasks: readonly T[], dayShown: string, blocks: readonly CalendarBlock[], links: BlockLinks): T[] {
  const startOf = (task: T) => {
    const block = placeTask(task, dayShown, blocks, links)?.block;
    return block ? Date.parse(block.start) : Number.MAX_SAFE_INTEGER;
  };
  return tasks.map((task) => ({ task, at: startOf(task) })).sort((a, b) => a.at - b.at).map((entry) => entry.task);
}

/** The one day a filter lists, when it lists one (blocks order a day, not a whole backlog). */
export const singleDayOf = (filter: DayFilter, now: Date = new Date()): string | null =>
  (filter.kind === 'today' ? dayKey(now) : filter.kind === 'day' ? filter.day : null);

/** A block's start as "6 AM" or "6:30 PM". */
export function blockTime(iso: string): string {
  const at = new Date(iso);
  const hour = at.getHours() % 12 || 12;
  const minutes = at.getMinutes() ? `:${String(at.getMinutes()).padStart(2, '0')}` : '';
  return `${hour}${minutes} ${at.getHours() < 12 ? byLang('AM', 'ص') : byLang('PM', 'م')}`;
}

/** Whether the calendar was read, but not lately. */
export const isCalendarStale = (fetchedAt: string | null, now: Date = new Date()): boolean => fetchedAt !== null && now.getTime() - Date.parse(fetchedAt) > STALE_AFTER_MS;

/** The links with a task put in a block, or (null) taken out of one. Links of long-gone days are dropped on the way. */
export function withTaskBlock(links: BlockLinks, taskId: string, block: CalendarBlock | null, now: Date = new Date()): BlockLinks {
  const oldest = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - KEEP_LINKS_DAYS));
  const tasks = Object.fromEntries(Object.entries(links.tasks).filter(([id, link]) => id !== taskId && link.day >= oldest));
  if (block) tasks[taskId] = { id: block.id, day: blockDayKey(block), title: block.title };
  return { tasks };
}
