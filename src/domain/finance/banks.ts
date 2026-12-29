import type { FinanceBanks } from '@/domain/finance/types';
import { tr } from '@/lib/i18n';

/** The four banks, as they are named on screen and in the log. */
export const BANK_LABELS: Record<keyof FinanceBanks, string> = {
  cib: tr('CIB'),
  ahly_main: tr('Ahly Main'),
  ahly_meeza: tr('Ahly Meeza'),
  bm: tr('Banque Misr'),
};

export const BANK_KEYS = Object.keys(BANK_LABELS) as Array<keyof FinanceBanks>;
