import { describe, expect, it } from 'vitest';
import { blockNow, dayLine, type DayFacts } from '@/domain/dayLine';

const facts: DayFacts = { open: 0, done: 0, carried: 0, focusMinutes: 0, glasses: 0, goal: 12, block: null };
const ar = (over: Partial<DayFacts>, period: Parameters<typeof dayLine>[1]) => dayLine({ ...facts, ...over }, period)?.line[1] ?? null;

describe('the line about the day', () => {
  it('says the most telling thing: what is late, then what is due, in the morning', () => {
    expect(ar({ open: 3, carried: 2 }, 'morning')).toBe('لسه عليك تاسكين من أيام فاتت يا {name}');
    expect(ar({ open: 3 }, 'morning')).toBe('صباح الخير يا {name}، عندك 3 تاسكات النهاردة');
  });

  it('praises a cleared list and a good stretch of focus', () => {
    expect(ar({ done: 4 }, 'afternoon')).toBe('خلّصت كل تاسكات النهاردة يا {name}');
    expect(ar({ focusMinutes: 120, open: 1 }, 'afternoon')).toBe('ركّزت ساعتين النهاردة يا {name}، شغل حلو');
  });

  it('names the block running, and counts what is left late in the day', () => {
    expect(ar({ block: 'Freelance', open: 2 }, 'noon')).toBe('ده وقت Freelance يا {name}');
    expect(ar({ open: 2 }, 'evening')).toBe('فاضل تاسكين على قفلة اليوم يا {name}');
    expect(ar({ glasses: 9 }, 'golden')).toBe('فاضل 3 كوبايات على هدف المية يا {name}');
  });

  it('keeps quiet with nothing to say, and deep in the night', () => {
    expect(ar({}, 'noon')).toBeNull();
    expect(ar({ open: 5 }, 'lateNight')).toBeNull();
  });

  it('takes the later of two blocks that overlap', () => {
    const block = (title: string, start: string, end: string) => ({ title, start, end });
    const blocks = [block('Sleep', '2026-12-23T21:00:00Z', '2026-12-24T04:00:00Z'), block('Study', '2026-12-23T22:00:00Z', '2026-12-24T01:00:00Z')];
    expect(blockNow(blocks, new Date('2026-12-23T23:00:00Z'))).toBe('Study');
    expect(blockNow(blocks, new Date('2026-12-23T12:00:00Z'))).toBeNull();
  });
});
