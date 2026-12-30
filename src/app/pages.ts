import { lazy } from 'react';
import { preloadWhenIdle } from '@/lib/idlePreload';

/**
 * The pages that load on first visit (which keeps the notes editor out of the first screen). `preloadPages` then
 * fetches them quietly, in the order they are most likely to be opened, once the first screen is up and the browser is idle —
 * so opening one finds its code already here instead of waiting for the network behind a blank page.
 */
const loaders = {
  water: () => import('@/features/water/Water'),
  pomodoro: () => import('@/features/focus/Pomodoro'),
  finance: () => import('@/features/finance/Finance'),
  health: () => import('@/features/health/Health'),
  workHub: () => import('@/features/work/WorkHub'),
  tasks: () => import('@/features/work/Tasks'),
  projects: () => import('@/features/work/Projects'),
  sprints: () => import('@/features/work/Sprints'),
  notes: () => import('@/features/work/Notes'),
  notePage: () => import('@/features/work/NotePage'),
  pages: () => import('@/features/work/Pages'),
  pageView: () => import('@/features/work/PageView'),
  activity: () => import('@/features/work/Activity'),
  sharedPageView: () => import('@/features/work/SharedPageView'),
  projectPage: () => import('@/features/work/ProjectPage'),
  settings: () => import('@/features/settings/SettingsDialog'),
  // Small parts first needed by something he does (⌘Z, a running timer): fetched early, so a publish since the page opened
  // can't leave them missing at that moment.
  undoMark: () => import('@/ui/UndoMark'),
  candle: () => import('@/ui/CandleFace'),
};

export const Water = lazy(() => loaders.water().then((m) => ({ default: m.Water })));
export const Pomodoro = lazy(() => loaders.pomodoro().then((m) => ({ default: m.Pomodoro })));
export const Finance = lazy(() => loaders.finance().then((m) => ({ default: m.Finance })));
export const Health = lazy(() => loaders.health().then((m) => ({ default: m.Health })));
export const WorkHub = lazy(() => loaders.workHub().then((m) => ({ default: m.WorkHub })));
export const Tasks = lazy(() => loaders.tasks().then((m) => ({ default: m.Tasks })));
export const Projects = lazy(() => loaders.projects().then((m) => ({ default: m.Projects })));
export const Sprints = lazy(() => loaders.sprints().then((m) => ({ default: m.Sprints })));
export const Notes = lazy(() => loaders.notes().then((m) => ({ default: m.Notes })));
export const NotePage = lazy(() => loaders.notePage().then((m) => ({ default: m.NotePage })));
export const Pages = lazy(() => loaders.pages().then((m) => ({ default: m.Pages })));
export const PageView = lazy(() => loaders.pageView().then((m) => ({ default: m.PageView })));
export const SharedPageView = lazy(() => loaders.sharedPageView().then((m) => ({ default: m.SharedPageView })));
export const Activity = lazy(() => loaders.activity().then((m) => ({ default: m.Activity })));
export const ProjectPage = lazy(() => loaders.projectPage().then((m) => ({ default: m.ProjectPage })));
// Winter's alone: outside it this is never fetched.
export const Snow = lazy(() => import('@/ui/snow/Snow').then((m) => ({ default: m.Snow })));
export const NewKeyAsk = lazy(() => import('@/shared/moneyLock/NewKeyAsk').then((m) => ({ default: m.NewKeyAsk })));
export const SettingsDialog = lazy(() => loaders.settings().then((m) => ({ default: m.SettingsDialog })));

/** Quietly fetches the pages this person can open (Finance and Activity are Hamed's), the small ones first and the notes editor last. */
export function preloadPages(isOwner: boolean): void {
  preloadWhenIdle([
    loaders.undoMark, loaders.candle, loaders.settings, loaders.water, loaders.pomodoro, loaders.workHub, loaders.tasks, loaders.projects, loaders.projectPage, loaders.sprints,
    ...(isOwner ? [loaders.finance, loaders.health, loaders.activity] : []),
    loaders.notes, loaders.notePage, ...(isOwner ? [loaders.pages, loaders.pageView] : []),
  ]);
}
