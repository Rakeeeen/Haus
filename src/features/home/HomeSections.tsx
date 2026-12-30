import React from 'react';
import { AnimatePresence } from 'framer-motion';
import type { Viewer } from '@/domain/access';
import { HomeCardBody } from '@/features/home/HomeCardBody';
import { HomeFooter } from '@/features/home/HomeFooter';
import { buildSectionCards, type SectionCard } from '@/features/home/sectionCards';
import { StripStack } from '@/features/home/StripStack';
import type { HomeData } from '@/features/home/useHomeData';
import { useHomeLastPage } from '@/features/home/useHomeLastPage';
import { useHomeStage } from '@/features/home/useHomeStage';
import { useNightAsk } from '@/shared/focus/NightOpen';

/** The sections as strips, one open as its card, and today's date under them. */
export const HomeSections: React.FC<{ data: HomeData; viewer: Viewer; now: Date; navigate: (to: string) => void }> = ({ data, viewer, now, navigate }) => {
  const { isOwner, focus, water, tasks, health, totalPhysical } = data;
  const { pomodoro } = focus;
  const { selection, zen, wide } = useHomeStage({ focusRunning: focus.running, focusActive: pomodoro.mode === 'focus' && focus.running, now });
  const lastPage = useHomeLastPage(isOwner, selection.activeCardId === 'pages');
  const cards = buildSectionCards({
    isOwner, glasses: water.glasses || 0, waterGoal: water.goal, dueToday: tasks.dueToday, taskProgress: tasks.progress, totalPhysical, caloriesLeft: health.left, page: lastPage,
    focus: { running: pomodoro.running, overtime: pomodoro.isOvertime, paused: focus.paused, mode: pomodoro.mode, timeLeft: pomodoro.timeLeft, overtimeSeconds: pomodoro.overtime, minutes: focus.minutes, hours: focus.hours },
  });
  const open = (card: SectionCard) => { if (card.route) navigate(card.route); };
  const night = useNightAsk();
  const { focusCard } = data;
  /** A phone's Focus card has no button: two presses start it, or go on with it; one already running opens its page. */
  const startOrOpen = (card: SectionCard, e: React.MouseEvent) => {
    if (pomodoro.running || pomodoro.isOvertime || focusCard.fridayLocked) open(card);
    else if (focusCard.nightLocked) night.ask();
    else focusCard.onStart(e);
  };
  const twice = (card: SectionCard, e: React.MouseEvent) => {
    if (card.id === 'water') water.addCup(e);
    else if (card.id === 'pomodoro' && !wide) startOrOpen(card, e);
    else open(card);
  };
  return (
    <>
      <StripStack cards={cards} activeCardId={selection.activeCardId} zen={zen} wide={wide}
        figures={{ clock: data.clock, totalPhysical, waterFillLevel: water.fillLevel }}
        body={(card) => <HomeCardBody card={card} data={data} viewer={viewer} lastPage={lastPage} onOpenPage={(id) => navigate(`work/pages/${id}`)} />}
        // A second press: Water logs a glass, a phone's Focus starts, the others open their page.
        actions={{ onPick: selection.pickCard, onShow: open, onDouble: twice }} />
      {night.dialog}
      {/* A grown card takes the window to its foot: the date is not left to scroll to under it. */}
      <AnimatePresence initial={false}>{!zen.zenActive && <HomeFooter key="date" now={now} />}</AnimatePresence>
    </>
  );
};
