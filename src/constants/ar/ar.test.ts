import { describe, expect, it } from 'vitest';
import { DATES } from '@/constants/ar/dates';
import { MONEY } from '@/constants/ar/finance';
import { FOCUSING } from '@/constants/ar/focus';
import { HEALTH } from '@/constants/ar/health';
import { HOME } from '@/constants/ar/home';
import { SHARED } from '@/constants/ar/shared';
import { WATER } from '@/constants/ar/water';
import { WORK } from '@/constants/ar/work';

describe('the Arabic words', () => {
  it('never say one English key two ways in two files (the later would win everywhere)', () => {
    const said = new Map<string, Set<string>>();
    for (const words of [SHARED, DATES, HOME, HEALTH, FOCUSING, MONEY, WORK, WATER]) {
      for (const [key, arabic] of Object.entries(words)) said.set(key, (said.get(key) ?? new Set()).add(arabic));
    }
    // «More» is a button's name in two places, read by a screen reader only.
    expect([...said].filter(([key, ways]) => ways.size > 1 && key !== 'More').map(([key]) => key)).toEqual([]);
  });
});
