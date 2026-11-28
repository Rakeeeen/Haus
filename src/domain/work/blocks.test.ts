import { describe, expect, it } from 'vitest';
import {
  blockDayKey, blockPickingDay, blocksOn, blockTime, findBlock, isCalendarStale, orderByBlock, placeTask, toCalendar, toLinks, withTaskBlock,
  type BlockLinks, type CalendarBlock,
} from '@/domain/work/blocks';

/** A block on a day of November 2026 (local time); an hour of 24 or more runs into the next day. */
const block = (title: string, from: number, to: number, day = 29): CalendarBlock => ({
  id: `${title}-${day}-${from}`, title, start: new Date(2026, 10, day, from).toISOString(), end: new Date(2026, 10, day, to).toISOString(),
});
const TODAY = '2026-11-29';
const MORNING = block('Rakeeen', 6, 10);
const AFTERNOON = block('Rakeeen', 14, 18);
const DAY = [block('Start', 4, 5), MORNING, AFTERNOON, block('Sleep', 21, 28)];
const task = (id: string) => ({ id });
const at = (hour: number, minute = 0) => new Date(2026, 10, 29, hour, minute);
const linked = (...pairs: [string, CalendarBlock][]): BlockLinks => pairs.reduce((links, [id, b]) => withTaskBlock(links, id, b, at(5)), { tasks: {} } as BlockLinks);

describe('blockDayKey', () => {
  it('gives a block before 04:00 to the day before', () => {
    expect(blockDayKey(block('Late', 25, 26))).toBe(TODAY);
    expect(blockDayKey(block('Start', 4, 5))).toBe(TODAY);
  });
});

describe('blocksOn', () => {
  it('keeps one day, in order', () => {
    const all = [block('b', 10, 11), block('a', 6, 7), block('other', 6, 7, 30)];
    expect(blocksOn(all, TODAY).map((b) => b.title)).toEqual(['a', 'b']);
  });
});

describe('blockPickingDay', () => {
  it('is today, unless the task starts later', () => {
    expect(blockPickingDay(null, at(9))).toBe(TODAY);
    expect(blockPickingDay('2026-11-20', at(9))).toBe(TODAY);
    expect(blockPickingDay('2026-12-02', at(9))).toBe('2026-12-02');
  });
});

describe('placeTask', () => {
  it('tells two blocks of one name apart', () => {
    const links = linked(['t', AFTERNOON]);
    expect(placeTask(task('t'), TODAY, DAY, links, at(7))).toEqual({ name: 'Rakeeen', block: AFTERNOON, state: 'upcoming' });
  });

  it('says whether the block is now, coming or gone', () => {
    const links = linked(['t', MORNING]);
    expect(placeTask(task('t'), TODAY, DAY, links, at(5))?.state).toBe('upcoming');
    expect(placeTask(task('t'), TODAY, DAY, links, at(7))?.state).toBe('now');
    expect(placeTask(task('t'), TODAY, DAY, links, at(10))?.state).toBe('past');
  });

  it('counts how far through a running block it is', () => {
    const links = linked(['t', MORNING]);
    expect(placeTask(task('t'), TODAY, DAY, links, at(7))?.progress).toBe(0.25);
    expect(placeTask(task('t'), TODAY, DAY, links, at(5))?.progress).toBeUndefined();
  });

  it('says nothing for another day\'s block, no block, or no calendar', () => {
    const links = linked(['t', block('Rakeeen', 6, 10, 28)]);
    expect(placeTask(task('t'), TODAY, DAY, links, at(7))).toBeNull();
    expect(placeTask(task('other'), TODAY, DAY, links, at(7))).toBeNull();
    expect(placeTask(task('t'), TODAY, [], linked(['t', MORNING]), at(7))).toBeNull();
  });

  it('follows a block that was moved, and says when it is gone', () => {
    const links = linked(['t', MORNING]);
    const moved = { ...MORNING, start: at(12).toISOString(), end: at(13).toISOString() };
    expect(placeTask(task('t'), TODAY, [moved], links, at(7))?.block).toEqual(moved);
    expect(placeTask(task('t'), TODAY, [block('Start', 4, 5)], links, at(7))).toEqual({ name: 'Rakeeen', block: null, state: 'off' });
  });
});

describe('findBlock', () => {
  const link = { id: 'old', day: TODAY, title: 'Rakeeen' };
  it('takes the one block of the same name when the entry was made again, and none when two could be it', () => {
    expect(findBlock(link, [MORNING, block('Sleep', 21, 28)])).toBe(MORNING);
    expect(findBlock(link, DAY)).toBeNull();
  });
});

describe('orderByBlock', () => {
  it('puts tasks in the order of their blocks, the rest after, keeping the given order within each', () => {
    const links = linked(['late', AFTERNOON], ['early-b', MORNING], ['early-a', MORNING]);
    const tasks = [task('none'), task('late'), task('early-b'), task('early-a')];
    expect(orderByBlock(tasks, TODAY, DAY, links).map((t) => t.id)).toEqual(['early-b', 'early-a', 'late', 'none']);
  });
});

describe('links', () => {
  it('puts a task in a block and takes it out', () => {
    const links = linked(['t', MORNING]);
    expect(links.tasks.t).toEqual({ id: MORNING.id, day: TODAY, title: 'Rakeeen' });
    expect(withTaskBlock(links, 't', null, at(5)).tasks).toEqual({});
  });

  it('forgets links of days long gone', () => {
    const old: BlockLinks = { tasks: { gone: { id: 'x', day: '2026-10-01', title: 'a' }, kept: { id: 'y', day: '2026-11-10', title: 'b' } } };
    expect(Object.keys(withTaskBlock(old, 't', MORNING, at(5)).tasks).sort()).toEqual(['kept', 't']);
  });

  it('reads whatever is stored, leaving out what is not a link', () => {
    expect(toLinks(undefined)).toEqual({ tasks: {} });
    expect(toLinks({ tasks: { a: 'Rakeeen', b: { id: '1', day: TODAY, title: 'x' } } })).toEqual({ tasks: { b: { id: '1', day: TODAY, title: 'x' } } });
    expect(toCalendar({} as never)).toEqual({ blocks: [], fetchedAt: null });
  });
});

describe('blockTime', () => {
  it('writes twelve-hour times', () => {
    expect(blockTime(at(6).toISOString())).toBe('6 AM');
    expect(blockTime(at(0).toISOString())).toBe('12 AM');
    expect(blockTime(at(18, 30).toISOString())).toBe('6:30 PM');
  });
});

describe('isCalendarStale', () => {
  it('is stale three hours after the last read', () => {
    expect(isCalendarStale(at(6).toISOString(), at(8))).toBe(false);
    expect(isCalendarStale(at(6).toISOString(), at(10))).toBe(true);
    expect(isCalendarStale(null, at(10))).toBe(false);
  });
});
