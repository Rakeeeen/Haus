import { arabicCount, MONTH } from '@/domain/arabicCount';
import { byLang, tr } from '@/lib/i18n';

/** The billing cycles a plan can have, in months. */
export const CYCLES = [1, 3, 12] as const;
export const MONTHS = [tr('Jan'), tr('Feb'), tr('Mar'), tr('Apr'), tr('May'), tr('Jun'), tr('Jul'), tr('Aug'), tr('Sep'), tr('Oct'), tr('Nov'), tr('Dec')] as const;
/** A cycle as a line on a plan says it. */
export const cycleName = (interval: number) => (interval === 1 ? tr('Monthly') : interval === 12 ? tr('Yearly') : byLang(`Every ${interval} months`, `كل ${arabicCount(interval, MONTH)}`));
/** A cycle as the choice in the form says it. */
export const cycleChoice = (interval: number) => (interval === 1 ? tr('Monthly') : interval === 12 ? tr('Yearly') : byLang(`${interval} months`, arabicCount(interval, MONTH)));
