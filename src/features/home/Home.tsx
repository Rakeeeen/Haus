import { BigCardBody } from '@/features/home/BigCardBody';
import { HomeDialogs, type HomeDialog } from '@/features/home/HomeDialogs';
import { useHomeFocus } from '@/features/home/useHomeFocus';
import { useHomeWater } from '@/features/home/useHomeWater';
import { PageFrame } from '@/ui/PageFrame';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { NAME } from '@/constants/brand';
import { SPRING, stagePose } from '@/ui/springPose';
import { PixelDateTile } from '@/ui/PixelCalendar';
import { useElementHeight, useMediaQuery } from '@/ui/useElementHeight';
import { isDarkTheme, setTheme } from '@/lib/theme';
import { signOutUser } from '@/data/auth';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { useFridayGate } from '@/data/useFridayGate';
import { useGuests } from '@/data/useMembers';
import { usePrayer } from '@/data/usePrayer';
import { useWeather } from '@/data/useWeather';
import type { Viewer } from '@/domain/access';
import { extraClocksFor, getClockParts, HOME_TIME_ZONE, type WorldClockId } from '@/domain/clock';
import { emailHash } from '@/lib/hashText';
import { computeNextPrayer, getDayMoments } from '@/domain/devotion/prayer';
import { isFocusNightLockedFor } from '@/domain/dayRules';
import { getDateParts } from '@/domain/month';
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
import { useCardSelection } from '@/features/home/useCardSelection';
import { useDailySnapshot } from '@/features/home/useDailySnapshot';
import { useDockTouch } from '@/features/home/useDockTouch';
import { useGreeting } from '@/features/home/useGreeting';
import { useHomeTasks } from '@/features/home/useHomeTasks';
import { useNow } from '@/features/home/useNow';
import { useZenMode } from '@/features/home/useZenMode';
import { useSwipeCards } from '@/features/home/useSwipeCards';

interface HomeProps {
  navigate: (to: string) => void;
  /** Who is looking: the owner sees everything; a guest sees no finance and is greeted by their own name. */
  viewer: Viewer;
}

/**
 * Home: the greeting line, the dock of small cards on the left, the big card, and today's date. This file only wires the
 * pieces together — each has a file of its own beside it: `useGreeting`, `useDailySnapshot`, `useCardSelection`,
 * `useZenMode`, `useDockTouch` (the logic), and `HomeHeader`, `Dock`, `BigCard`, `FingerprintModal` (the parts).
 */
export const Home: React.FC<HomeProps> = ({ navigate, viewer }) => {
  const isOwner = viewer.role === 'owner';
  // Clocks given to one person: matched on the hash of their email, worked out once.
  const [extraClocks, setExtraClocks] = useState<WorldClockId[]>([]);
  useEffect(() => {
    let current = true;
    void emailHash(viewer.email).then((hash) => { if (current) setExtraClocks(extraClocksFor(hash)); });
    return () => { current = false; };
  }, [viewer.email]);
  const reduceMotion = useReducedMotion();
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
  // A new focus session can't start between Isha and Fajr (the Pomodoro page enforces the same; the card's Start is a second way in).
  const focusNightLocked = isFocusNightLockedFor(role, times, now);
  const { friday, includedToday } = useFridayGate(now);
  const focusFridayLocked = friday && !includedToday;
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
  const [isDark, setIsDark] = useState(isDarkTheme);
  const toggleTheme = () => { setTheme(!isDark); setIsDark(!isDark); };
  // Logging out stops a running focus session, so it asks first.
  const handleLogout = () => (focus.running ? setDialog('logout') : void signOutUser());

  // ── The dock and the big card ──────────────────────────────────────────────────────────────────
  const selection = useCardSelection({ focusRunning: focus.running, beforeFajr, now });
  const { displayedCardId } = selection;
  const zen = useZenMode({ displayedCardId, focusActive: pomodoro.mode === 'focus' && focus.running, now });
  const touch = useDockTouch();
  const isLgUp = useMediaQuery('(min-width: 1024px)');
  const stage = stagePose(
    reduceMotion || zen.zenActive ? null : touch.stageTouch,
    reduceMotion || zen.zenActive ? null : touch.pressedCardId ? 'press' : touch.hoveredCardId ? 'hover' : null,
    isLgUp,
  );

  // The big card is as tall as the dock (and, in zen mode, as the whole column), measured, not hardcoded.
  const dockRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const dockHeight = useElementHeight(dockRef);
  const mainHeight = useElementHeight(mainRef);
  // Every mount starts with the dock unmeasured, so the first real height is a snap, not a "grows, then shrinks" on every
  // visit. Set only after that first render has committed, so zen's own height changes (well after mount) still animate.
  const heightSettledRef = useRef(false);
  useEffect(() => { if (dockHeight !== null) heightSettledRef.current = true; }, [dockHeight]);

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
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onOpenGuests={() => setDialog('guests')}
        paused={system.paused}
        onTogglePause={() => (system.paused ? void system.setPaused(false) : setDialog('pause'))}
        onLogout={handleLogout}
      />

      <main
        ref={mainRef}
        className="w-full max-w-[1400px] mx-auto flex-1 flex flex-col lg:flex-row gap-4 md:gap-6 lg:gap-8 items-stretch lg:items-start"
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
          height={(zen.zenActive ? (mainHeight ?? dockHeight) : dockHeight) ?? 740}
          animateHeight={heightSettledRef.current}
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
            water={{ glasses, fillLevel: water.fillLevel, locked: water.locked, onAddGlass: water.addCup }}
            focus={{
              running: pomodoro.running, overtime: pomodoro.isOvertime, paused: focus.paused, mode: pomodoro.mode,
              overtimeSeconds: pomodoro.overtime, timeLeft: pomodoro.timeLeft, totalSecs: focus.totalSecs,
              onResume: (e) => { e.stopPropagation(); pomodoro.start(); },
              focusMinutes: focus.minutes, focusHours: focus.hours, nightLocked: focusNightLocked, fridayLocked: focusFridayLocked,
              onStart: (e) => { e.stopPropagation(); if (!focusNightLocked && !focusFridayLocked) pomodoro.start(); },
            }}
            tasks={{ today: dueToday, blockOf, oldTask, ready: !!work?.ready, cheer, projectName, peopleOf: peopleOfTask, onFinish: (task) => work?.setTaskStatus(task, 'done'), onContextMenu: onTaskMenu }}
            totalPhysical={totalPhysical}
            time={{ clock, extraClocks }}
          />
        </BigCard>
      </main>

      {/* Today's date, centred in whatever room is left under the big card. It fades with the dock in zen mode, on the same
          spring; it needn't collapse its own height, since zen's height comes from measuring `main`, not from the footer. */}
      <motion.footer
        className="w-full max-w-[1400px] mx-auto flex-1 flex items-center justify-center overflow-hidden pt-6 sm:pt-10 max-sm:min-h-[132px] max-sm:touch-pan-y max-sm:select-none"
        {...(isPhone ? swipe : {})}
        initial={false}
        animate={{ opacity: zen.zenActive ? 0 : 1, scale: zen.zenActive ? 0.92 : 1, y: stage.footerShift }}
        transition={{ ...SPRING, opacity: { duration: 0.2 } }}
      >
        <PixelDateTile date={getDateParts(now)} width="clamp(56px, 5.5vw, 76px)" />
      </motion.footer>

      {isPhone && (
        <PhoneDock cards={dockCards} activeCardId={selection.activeCardId} clock={clock} totalPhysical={totalPhysical} onPick={selection.pickCard} onOpen={openCard} />
      )}

      <HomeDialogs open={dialog} onClose={closeDialog} isOwner={isOwner} avatar={avatar} system={system} guests={guestList} />
      {taskMenu}
      <FingerprintModal isOpen={dialog === 'fingerprint'} onClose={closeDialog} year={now.getFullYear()} currentMonth={now.getMonth()} dailyHistory={dailyHistory} />
    </PageFrame>
  );
};
