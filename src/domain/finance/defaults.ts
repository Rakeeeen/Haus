import finance from '@/constants/finance.json';
import type { FinanceBanks, FinanceBuckets } from '@/domain/finance/types';

/** Every bank at zero — also what stored balances are merged over, since a record can predate a bank being added. */
export const EMPTY_BANKS: FinanceBanks = { cib: 0, ahly_main: 0, ahly_meeza: 0, bm: 0 };

/** Every bucket at zero — likewise merged under stored balances. */
export const EMPTY_BUCKETS: FinanceBuckets = { tawarr2: 0, mustaqbal: 0, basmala: 0, sadaqa: 0 };

/**
 * Hamed's monthly salary until he sets one: he changes it from the Payit tab (stored as `finance_salary`), and both the app and
 * the bot's daily report read that. Lives in `constants/finance.json` so the bot falls back to the very same number.
 */
export const MONTHLY_SALARY_EGP: number = finance.monthlySalaryEGP;
