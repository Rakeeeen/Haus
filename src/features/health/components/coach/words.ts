/** The advisor's figures and codes, put into words. */
import type { Pattern } from '@/domain/health/coach/patterns';
import type { Action, ActionKind } from '@/domain/health/coach/plan';
import type { PillarReport } from '@/domain/health/coach/report';
import type { Pillar } from '@/domain/health/coach/types';
import type { Recovery } from '@/domain/health/recovery';
import { count, hourSaid, spoken } from '@/domain/health/words';
import { tr } from '@/lib/i18n';

export const PILLAR_NAME: Record<Pillar, () => string> = {
  sleep: () => tr('Sleep'), move: () => tr('Movement'), food: () => tr('Food'), water: () => tr('Water'),
};

export const actionTitle = ({ kind, reason, target }: Action): string => ({
  bed: () => (reason === 'study' ? tr('Stop at {bed} and sleep at once', { bed: hourSaid(target) }) : tr('Be in bed at {bed}', { bed: hourSaid(target) })),
  steps: () => tr('Walk {n} steps', { n: count(target) }),
  water: () => tr('Drink {n} glasses', { n: target }),
  log: () => tr('Write all your meals'),
  budget: () => tr('Stay within {n} calories', { n: count(target) }),
  weigh: () => tr('Weigh yourself'),
} satisfies Record<ActionKind, () => string>)[kind]();

export const actionWhy = ({ reason, figure }: Action): string => ({
  study: () => tr('Phone away when you close the book; a 20-minute nap after Dhuhr makes up some of it.'),
  tired: () => tr('Your heart says your body has not recovered. Sleep is what fixes it.'),
  exam: () => tr('Your exam is near: a slept head holds what you studied.'),
  'short-night': () => tr('Last night was only {time}.', { time: spoken(figure) }),
  'short-week': () => tr('You averaged {time} a night this week.', { time: spoken(figure) }),
  'low-week': () => tr('Your week’s average was {n}; this is one step up.', { n: count(figure) }),
  unwritten: () => tr('Only {n} of the last 7 days are written, so your food can’t be judged.', { n: figure }),
  over: () => tr('You went over on {n} days this week.', { n: figure }),
  unweighed: () => (figure ? tr('Your last weighing was {n} days ago.', { n: figure }) : tr('No weight yet: without it nothing shows if you are getting better.')),
}[reason]());

export const findingOf = ({ id, average, count: n, days }: PillarReport): string => {
  if (!days) return tr('Nothing counted this week.');
  if (id === 'sleep') return tr('{time} a night; late to bed on {n} nights.', { time: spoken(average), n });
  if (id === 'move') return tr('{steps} steps a day; goal met on {n} days.', { steps: count(average), n });
  if (id === 'water') return tr('{g} glasses a day; goal met on {n} days.', { g: average, n });
  return tr('Written on {d} days, within your calories on {n}.', { d: days, n });
};

export const recoveryWords: Record<Recovery['level'], () => string> = {
  tired: () => tr('Your body is still tired today'),
  usual: () => tr('Your body is as usual today'),
  fresh: () => tr('Your body is well rested today'),
};

export const patternWords = ({ measure, afterShort, afterFull }: Pattern): string => ({
  eaten: () => tr('After a short night you eat {a} calories; after a full one, {b}.', { a: count(afterShort), b: count(afterFull) }),
  steps: () => tr('After a short night you walk {a} steps; after a full one, {b}.', { a: count(afterShort), b: count(afterFull) }),
  focus: () => tr('After a short night you focus {a}; after a full one, {b}.', { a: spoken(afterShort), b: spoken(afterFull) }),
}[measure]());
