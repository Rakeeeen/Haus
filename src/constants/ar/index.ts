import { DATES } from '@/constants/ar/dates';
import { FOCUSING } from '@/constants/ar/focus';
import { MONEY } from '@/constants/ar/finance';
import { WORK } from '@/constants/ar/work';
import { HOME } from '@/constants/ar/home';
import { HEALTH } from '@/constants/ar/health';
import { SHARED } from '@/constants/ar/shared';
import { WATER } from '@/constants/ar/water';
import { MONEY_LOCK } from '@/constants/ar/moneyLock';

/** The app's Arabic, by its English. Polished Egyptian colloquial, never Modern Standard; digits stay 0-9. */
export const AR = { ...SHARED, ...DATES, ...HOME, ...HEALTH, ...FOCUSING, ...MONEY, ...WORK, ...WATER, ...MONEY_LOCK } as const;
