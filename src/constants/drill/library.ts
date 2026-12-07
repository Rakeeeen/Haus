import { DECISIONS } from '@/constants/drill/tools/decisions';
import { IDEAS } from '@/constants/drill/tools/ideas';
import { OPPORTUNITY } from '@/constants/drill/tools/opportunity';
import { PROBLEM } from '@/constants/drill/tools/problem';
import { SYSTEMS } from '@/constants/drill/tools/systems';
import { TRAPS } from '@/constants/drill/tools/traps';
import { interleave } from '@/domain/drill/tools';

/**
 * The thinking tools, in the order new ones come (one from each group in turn). One new tool a day: 60 last about two months.
 *
 * ADDING A BATCH (when the session says new tools are running out — Hamed asks Claude for 60 more):
 * - write the new tools in new files beside these (e.g. `tools/problem2.ts`), same shape, same six groups, in Egyptian Arabic;
 * - add them AFTER the current ones below (append to the groups' lists here), so the order of the tools already learned
 *   doesn't change;
 * - every `id` is new and unique, and an id is never renamed or reused: progress is kept under it.
 * Tools already learned keep coming back in the reviews whatever is added.
 */
export const LIBRARY = interleave([PROBLEM, SYSTEMS, DECISIONS, TRAPS, IDEAS, OPPORTUNITY]);

/** When this few new tools are left, the session asks for a new batch. */
export const REFILL_AT = 7;
