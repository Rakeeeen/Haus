import { BigCardBody } from '@/features/home/BigCardBody';
import { HomeDialogs, type HomeDialog } from '@/features/home/HomeDialogs';
import { useHomeFocus } from '@/features/home/useHomeFocus';
import { useHomeWater } from '@/features/home/useHomeWater';
import { PageFrame } from '@/ui/PageFrame';
import React, { useEffect, useMemo, useState } from 'react';
import { NAME } from '@/constants/brand';
import { useMediaQuery } from '@/ui/useElementHeight';
import { signOutUser } from '@/data/auth';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { useGuests } from '@/data/useMembers';
import { usePrayer } from '@/data/usePrayer';
import { useWeather } from '@/data/useWeather';
import type { Viewer } from '@/domain/access';
import { getClockParts, HOME_TIME_ZONE } from '@/domain/clock';
import { computeNextPrayer, getDayMoments } from '@/domain/devotion/prayer';
import { lookerKey, peopleOf } from '@/domain/work/people';
import type { Task } from '@/domain/work/types';
import { BigCard } from '@/features/home/BigCard';
import { PhoneDock } from '@/features/home/PhoneDock';
import type { DockCard } from '@/features/home/Dock';
import { buildDockCards } from '@/features/home/dockCards';
import { Dock } from '@/features/home/Dock';
import { FingerprintModal } from '@/features/home/FingerprintModal';
import { HomeHeader } from '@/features/home/HomeHeader';
import { useSystemStatus } from '@/data/useSystemStatus';
import { useAvatar } from '@/features/home/useAvatar';
import { useDailySnapshot } from '@/features/home/useDailySnapshot';
import { useGreeting } from '@/features/home/useGreeting';
import { useHomeTasks } from '@/features/home/useHomeTasks';
import { useNow } from '@/ui/useNow';
import { useSwipeCards } from '@/features/home/useSwipeCards';
import { HomeFooter } from '@/features/home/HomeFooter';
import { useExtraClocks } from '@/features/home/useExtraClocks';
import { useHomeStage } from '@/features/home/useHomeStage';
import { useHomeFocusCard } from '@/features/home/useHomeFocusCard';

interface HomeProps {
  navigate: (to: string) => void;
  /** Who is looking: the owner sees everything; a guest sees no finance and is greeted by their own name. */
  viewer: Viewer;
}

/**
 * Home: the greeting line, the dock of small cards on the left, the big card, and today's date. This file only wires the
 * pieces together — each has a file of its own beside it: `useGreeting`, `useDailySnapshot`, `useHomeStage` (the logic:
 * which card, zen mode, the dock under a finger), and `HomeHeader`, `Dock`, `BigCard`, `HomeFooter` (the parts).
 */
export const Home: React.FC<HomeProps> = ({ navigate, viewer }) => {
  const isOwner = viewer.role === 'owner';
  const extraClocks = useExtraClocks(viewer.email);
  const now = useNow();
  useEffect(() => { document.title = NAME; }, []);

  // ── Data ───────────────────────────────────────────────────────────────────────────────────────
  const [dialog, setDialog] = useState<HomeDialog>(null);
  const closeDialog = () => setDialog(null);
  const system = useSystemStatus(isOwner);
  const guestList = useGuests(isOwner, dialog === 'guests');
  const { work, dueToday, blockOf, progress, oldTask, cheer, onTaskMenu, taskMenu, projectName } = useHomeTasks(now);

  const [financeBanks] = useFirebaseSync<Record<string, number>>('finance_banks', {});
  const totalPhysical = Object.values(financeBanks).reduce((a, b) => a + (Number(b) || 0), 0);
  const focus = useHomeFocus();
  const { pomodoro } = focus;

  const { times, hijriDate } = usePrayer();
  const nextPrayer = useMemo(() => computeNextPrayer(times, now), [times, now]);
  const role = isOwner ? 'owner' : 'guest';
  const water = useHomeWater(role, times, now);
  const { glasses } = water;
  const weather = useWeather();
  const { dailyHistory, todayKey, journalEntry } = useDailySnapshot(glasses, focus.minutes, now);
  const focusCard = useHomeFocusCard(focus, role, times, now);
  const beforeFajr = now.getTime() < getDayMoments(times, now).fajr;
  const clock = getClockParts(HOME_TIME_ZONE, now);

  // ── Header ─────────────────────────────────────────────────────────────────────────────────────
  const greeting = useGreeting({
    isOwner,
    guestFirstName: viewer.firstName,
    now,
    glasses,
    focusMinutes: focus.minutes,
    session: { mode: pomodoro.mode, running: pomodoro.running, overtime: pomodoro.isOvertime, timeLeft: pomodoro.timeLeft, overtimeSeconds: pomodoro.overtime, totalSecs: focus.totalSecs },
    times,
    hijriDate,
    nextPrayer,
    weather,
    dailyHistory,
    todayKey,
    journalEntry,
  });
  const avatar = useAvatar();
  const lookerPhoto = isOwner ? avatar.avatarUrl ?? viewer.photoUrl : viewer.photoUrl;
  const peopleOfTask = (task: Task) => peopleOf(task, work?.projects ?? [], { key: lookerKey(isOwner, work?.guestUid ?? null), name: viewer.firstName, photoUrl: lookerPhoto });
  // Logging out stops a running focus session, so it asks first.
  const handleLogout = () => (focus.running ? setDialog('logout') : void signOutUser());

  // ── The dock and the big card ──────────────────────────────────────────────────────────────────
  const { selection, zen, touch, isLgUp, stage, dockRef, mainRef, cardHeight, animateHeight } =
    useHomeStage({ focusRunning: focus.running, focusActive: pomodoro.mode === 'focus' && focus.running, beforeFajr, now });
  const { displayedCardId } = selection;

  const dockCards = buildDockCards({
    isOwner,
    glasses: glasses || 0,
    dueToday,
    taskProgress: progress,
    totalPhysical,
    focus: { running: pomodoro.running, overtime: pomodoro.isOvertime, paused: focus.paused, mode: pomodoro.mode, timeLeft: pomodoro.timeLeft, overtimeSeconds: pomodoro.overtime, minutes: focus.minutes, hours: focus.hours },
  });

  // The second press on a small card: Water logs a glass, the others open their page.
  const openCard = (card: DockCard, e: React.MouseEvent) => (card.id === 'water' ? water.addCup(e) : card.route ? navigate(card.route) : undefined);
  const isPhone = useMediaQuery('(max-width: 639px)');
  const swipe = useSwipeCards(dockCards.map((c) => c.id), selection.activeCardId, selection.pickCard);
  // A running session's card swipes between its own faces, so there a swipe never changes cards.
  const hasFaces = displayedCardId === 'pomodoro' && (focus.running || pomodoro.isOvertime || focus.paused);
  return (
    <PageFrame className="relative max-sm:pb-[calc(7rem+env(safe-area-inset-bottom))]">
      {/* Hamed picks his own picture; a guest's is the one from their Google account, and can't be changed here. */}
      {isOwner && <input type="file" ref={avatar.fileInputRef} className="hidden" accept="image/*" onChange={avatar.onFileChange} />}

      <HomeHeader
        greeting={greeting.displayed}
        greetingVisible={greeting.visible}
        journalEntry={journalEntry}
        onNameClick={() => setDialog('fingerprint')}
        photoUrl={isOwner ? avatar.avatarUrl : viewer.photoUrl}
        initial={isOwner ? 'R' : viewer.firstName.charAt(0).toUpperCase()}
        uploading={avatar.uploading}
        onAvatarClick={isOwner ? avatar.openPicker : undefined}
        isOwner={isOwner}
        onOpenGuests={() => setDialog('guests')}
        paused={system.paused}
        onTogglePause={() => (system.paused ? void system.setPaused(false) : setDialog('pause'))}
        onLogout={handleLogout}
      />

      <main
        ref={mainRef}
        className="w-full max-w-page mx-auto flex-1 flex flex-col lg:flex-row gap-4 md:gap-6 lg:gap-8 items-stretch lg:items-start"
      >
        {!isPhone && <Dock
          cards={dockCards}
          activeCardId={selection.activeCardId}
          systemCardId={selection.systemCardId}
          zenActive={zen.zenActive}
          isLgUp={isLgUp}
          dockShift={stage.dockShift}
          touch={touch}
          dockRef={dockRef}
          waterFillLevel={water.fillLevel}
          clock={clock}
          totalPhysical={totalPhysical}
          onPick={selection.pickCard}
          // Water is the odd one out: double-click logs a glass instead of opening the page.
          onOpen={openCard}
        />}

        <BigCard
          stage={stage}
          isLgUp={isLgUp}
          height={cardHeight}
          animateHeight={animateHeight}
          touch={touch}
          zenActive={zen.zenActive}
          zenEdgeArmed={zen.zenEdgeArmed}
          onExitZen={zen.exitZen}
          visible={selection.bigCardVisible}
          swipe={isPhone && !hasFaces ? swipe : undefined}
          onOpen={() => { const route = dockCards.find((c) => c.id === selection.activeCardId)?.route; if (route) navigate(route); }}
        >
          <BigCardBody
            card={displayedCardId}
            water={{ glasses: water.dayGlasses, fillLevel: water.fillLevel, locked: water.locked, onAddGlass: water.addCup }}
            focus={focusCard}
            tasks={{ today: dueToday, blockOf, oldTask, ready: !!work?.ready, cheer, projectName, peopleOf: peopleOfTask, onFinish: (task) => work?.setTaskStatus(task, 'done'), onContextMenu: onTaskMenu }}
            totalPhysical={totalPhysical}
            time={{ clock, extraClocks }}
          />
        </BigCard>
      </main>

      <HomeFooter now={now} hidden={zen.zenActive} shift={stage.footerShift} swipe={isPhone ? swipe : undefined} />

      {isPhone && (
        <PhoneDock cards={dockCards} activeCardId={selection.activeCardId} clock={clock} totalPhysical={totalPhysical} onPick={selection.pickCard} onOpen={openCard} />
      )}

      <HomeDialogs open={dialog} onClose={closeDialog} isOwner={isOwner} avatar={avatar} system={system} guests={guestList} />
      {taskMenu}
      <FingerprintModal isOpen={dialog === 'fingerprint'} onClose={closeDialog} year={now.getFullYear()} currentMonth={now.getMonth()} dailyHistory={dailyHistory} />
    </PageFrame>
  );
};
