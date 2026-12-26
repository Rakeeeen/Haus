import type React from 'react';
import { NAME } from '@/constants/brand';
import { sectionMark } from '@/ui/sectionMark';
import { BOWL_ICON, FINANCE_ICON, FOCUS_ICON, HEALTH_ICON, HOME_ICON, PAGE_ICON, TASKS_ICON } from '@/ui/sketchIcons.data';
import { tr } from '@/lib/i18n';

type Mark = React.FC<{ size?: number }>;

const HOME = sectionMark(HOME_ICON);
const WATER = sectionMark(BOWL_ICON, '60 136 875 875');   // the bowl is drawn low and wide
const FOCUS = sectionMark(FOCUS_ICON);
const MONEY = sectionMark(FINANCE_ICON);
const TASKS = sectionMark(TASKS_ICON);
const HEALTH = sectionMark(HEALTH_ICON);
const PAGE = sectionMark(PAGE_ICON);

/** What a tab says and shows for each screen, before (or without) the page naming itself. */
const SCREENS: ReadonlyArray<readonly [RegExp, () => string, Mark]> = [
  [/^\/$/, () => tr('Home'), HOME], [/^\/water/, () => tr('Water'), WATER], [/^\/pomodoro/, () => tr('Focus'), FOCUS],
  [/^\/finance/, () => tr('Finance'), MONEY], [/^\/health/, () => tr('Health'), HEALTH], [/^\/work\/tasks/, () => tr('All tasks'), TASKS],
  [/^\/work\/projects/, () => tr('Projects'), TASKS], [/^\/work\/sprints/, () => tr('Sprints'), TASKS],
  [/^\/work\/notes/, () => tr('Notes'), PAGE], [/^\/(work\/pages|shared)/, () => tr('Pages'), PAGE],
  [/^\/work\/activity/, () => tr('Logs'), PAGE], [/^\/work/, () => tr('Tasks'), TASKS],
];

const screenOf = (path: string) => SCREENS.find(([pattern]) => pattern.test(path));
export const screenName = (path: string): string => screenOf(path)?.[1]() ?? NAME;
export const screenIcon = (path: string): Mark => screenOf(path)?.[2] ?? PAGE;
