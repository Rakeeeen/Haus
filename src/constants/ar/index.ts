import { DATES } from '@/constants/ar/dates';
import { FOCUSING } from '@/constants/ar/focus';
import { MONEY } from '@/constants/ar/finance';
import { WORK } from '@/constants/ar/work';
import { HOME } from '@/constants/ar/home';
import { SHARED } from '@/constants/ar/shared';
import { WATER } from '@/constants/ar/water';

/** The app's Arabic, by its English. Polished Egyptian colloquial, never Modern Standard; digits stay 0-9. */
export const AR = { ...SHARED, ...DATES, ...HOME, ...FOCUSING, ...MONEY, ...WORK, ...WATER } as const;
