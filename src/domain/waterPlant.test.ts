import { describe, expect, it } from 'vitest';
import { plantWords, plantGrowth, plantThirst, plantWeek } from '@/domain/waterPlant';

const times = { Fajr: '05:00', Maghrib: '17:00' } as never;
const at = (hour: number) => new Date(2026, 10, 29, hour);

describe('plantWords', () => {
  it('counts the glasses and says when it flowers or is thirsty', () => {
    expect(plantWords(2)).toBe('2 of 12 glasses');
    expect(plantWords(2, 0.8)).toBe('2 of 12 glasses · thirsty');
    expect(plantWords(14, 0.8)).toBe('14 of 12 glasses · in bloom');
  });
});

describe('plantThirst', () => {
  it('follows an even pace from Fajr to Maghrib, with a glass of grace', () => {
    expect(plantThirst({ glasses: 0, times, resting: false }, at(5))).toBe(0);
    expect(plantThirst({ glasses: 5, times, resting: false }, at(11))).toBe(0);
    expect(plantThirst({ glasses: 3, times, resting: false }, at(11))).toBe(0.5);
    expect(plantThirst({ glasses: 0, times, resting: false }, at(16))).toBe(1);
  });

  it('rests once water has closed or the goal is met', () => {
    expect(plantThirst({ glasses: 0, times, resting: true }, at(16))).toBe(0);
    expect(plantThirst({ glasses: 12, times, resting: false }, at(16))).toBe(0);
  });
});

describe('plantWeek', () => {
  it('gives the seven days ending today, today counted live', () => {
    const today = at(9).toDateString();
    const week = plantWeek({ [new Date(2026, 10, 28).toDateString()]: 12, [today]: 1 }, today, 5);
    expect(week).toHaveLength(7);
    expect(week[0].date.getDate()).toBe(23);
    expect(week[5].glasses).toBe(12);
    expect(week[6]).toMatchObject({ key: today, glasses: 5, current: true });
    expect(week[4].glasses).toBe(0);
  });
});

describe('plantGrowth', () => {
  it('stands taller with every glass', () => {
    const stems = Array.from({ length: 13 }, (_, glasses) => plantGrowth(glasses / 12).stem);
    expect(new Set(stems).size).toBe(13);
    expect(stems).toEqual([...stems].sort((a, b) => a - b));
    expect(plantGrowth(1)).toMatchObject({ stem: 1, drop: 0 });
  });

  it('puts out its leaves on the way and flowers only at the goal', () => {
    expect(plantGrowth(2 / 12)).toMatchObject({ lowLeaf: false, highLeaf: false, head: 'sprout' });
    expect(plantGrowth(5 / 12)).toMatchObject({ lowLeaf: true, highLeaf: false });
    expect(plantGrowth(10 / 12)).toMatchObject({ highLeaf: true, head: 'bud' });
    expect(plantGrowth(11 / 12).head).toBe('bud');
    expect(plantGrowth(1).head).toBe('bloom');
  });
});
