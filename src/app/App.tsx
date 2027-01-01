import { AwayAsk } from '@/shared/focus/AwayAsk';
import { BannerAsk } from '@/app/BannerAsk';
import { MotionConfig } from 'framer-motion';
import { useLight, watchPerformance } from '@/lib/performanceMode';
import React, { Suspense, useEffect } from 'react';
import { HashRouter, useLocation } from 'react-router-dom';
import { Login } from '@/features/auth/Login';
import { TouchIDGate } from '@/features/auth/TouchIDGate';
import { NoAccess } from '@/features/auth/NoAccess';
import { GuestCodeGate } from '@/features/auth/GuestCodeGate';
import { GuestCodeBanner } from '@/features/auth/GuestCodeBanner';
import { GuestEntered } from '@/features/auth/GuestEntered';
import { PausedScreen } from '@/features/auth/PausedScreen';
import { useSystemStatus } from '@/data/useSystemStatus';
import { googleOf, signOutUser } from '@/data/auth';
import { TooltipLayer } from '@/ui/TooltipLayer';
import { FloatingTimer } from '@/features/focus/FloatingTimer';
import { AuthProvider, useAuth } from '@/features/auth/useAuth';
import { PomodoroProvider } from '@/data/usePomodoro';
import { WorkProvider } from '@/data/useWork';
import { UndoShortcut } from '@/ui/UndoShortcut';
import { UndoDeleteBar } from '@/features/work/components/UndoDeleteBar';
import { DailyResetManager } from '@/app/DailyResetManager';
import { FocusTaskWatcher } from '@/app/FocusTaskWatcher';
import { GuestReporter } from '@/app/GuestReporter';
import { GoldPriceRefresher } from '@/app/GoldPriceRefresher';
import { DesktopSettings } from '@/app/DesktopSettings';
import { QuitHold } from '@/app/QuitHold';
import { hasOverlayTitleBar, isDesktopApp, extraWindowTab } from '@/lib/desktopShell';
import { DeviceCodeBanner } from '@/features/auth/DeviceCodeBanner';
import { useNav } from '@/app/useNav';
import { Notifier } from '@/app/Notifier';
import { NoticeFloat } from '@/shared/notices/NoticeFloat';
import { useSettingsShortcut } from '@/app/useSettingsShortcut';
import { useDeviceWishes } from '@/app/useDeviceWishes';
import { useHasRained, useRain } from '@/lib/rainChoice';
import { usePressHold } from '@/ui/usePressHold';
import { useKeyboardInset } from '@/ui/useKeyboardInset';
import { useHistorySwipe } from '@/ui/useHistorySwipe';
import { EdgeBack } from '@/ui/EdgeBack';
import { HistorySwipeArrow } from '@/ui/HistorySwipeArrow';
import { SharedArea } from '@/app/SharedArea';
import { NewKeyAsk, preloadPages, SettingsDialog, HomeRain } from '@/app/pages';
import { useSettingsSection } from '@/lib/settingsDialog';
import { SignedInRoutes } from '@/app/SignedInRoutes';
import '@/styles/global.css';

// The Mac app's tabs: the website never shows them, so it never downloads them.
const TabBar = React.lazy(() => import('@/app/TabBar').then((m) => ({ default: m.TabBar })));
const AppRoutes: React.FC = () => {
  usePressHold();
  const raining = useRain();
  const hasRained = useHasRained(raining);
  useKeyboardInset();
  useHistorySwipe();
  const location = useLocation();
  const { user, role, firstName, approved, accessError, biometricCleared, setBiometricCleared } = useAuth();

  // Hamed can pause Haus for every guest; a guest's screen follows his switch live.
  const system = useSystemStatus(role === 'guest');

  const nav = useNav();
  useSettingsShortcut(nav);
  const settingsAt = useSettingsSection();

  // Derive current page from location
  const currentPage = location.pathname.replace('/', '') || 'home';

  // A device that nothing else decides about is timed once someone is in (lib/performanceMode).
  useEffect(() => (user ? watchPerformance() : undefined), [user]);

  // Once someone is in and the first screen is up, the other pages' code is fetched in the background.
  const signedInAs = user ? role : 'none';
  useDeviceWishes(signedInAs === 'owner');
  useEffect(() => { if (signedInAs === 'owner' || signedInAs === 'guest') preloadPages(signedInAs === 'owner'); }, [signedInAs]);

  if (!user) {
    return (
      <div className="min-h-screen">
        {isDesktopApp() && <DesktopSettings />}
        <Login />
      </div>
    );
  }

  // Signed in with Google but not invited to Haus: only pages shared with their e-mail, if any; nothing else is loaded.
  if (role === 'none') {
    return (
      <div className="min-h-screen">
        <SharedArea user={user} firstName={firstName} nothing={<NoAccess user={user} error={accessError} />} />
      </div>
    );
  }

  // Paused by Hamed: a guest (whatever else they were about to see) gets the resting page, and it lifts by itself.
  if (role === 'guest' && system.paused) {
    return (
      <div className="min-h-screen">
        <PausedScreen message={system.message} onSignOut={() => signOutUser()} />
      </div>
    );
  }

  // An invited guest has no fingerprint here: a code Hamed gives them lets them in.
  if (role === 'guest' && !approved) {
    return (
      <div className="min-h-screen">
        <GuestCodeGate user={user} />
      </div>
    );
  }

  // The fingerprint is Hamed's alone.
  if (role === 'owner' && !biometricCleared) {
    return (
      <div className="min-h-screen">
        <TouchIDGate user={user} onCleared={() => setBiometricCleared(true)} />
      </div>
    );
  }

  const person = { name: user.displayName || firstName, email: user.email ?? '', google: googleOf(user)?.email ?? user.email ?? '', photoUrl: user.photoURL };
  const routes = <SignedInRoutes navigate={nav} user={user} isOwner={role === 'owner'} firstName={firstName} person={person} />;

  return (
    <div className="min-h-screen overflow-x-clip">
      {/* Rain is Home's: leaving it, or turning it off, lets what is in the air finish its fall (ui/rain). */}
      {hasRained && <Suspense fallback={null}><HomeRain on={raining && currentPage === 'home'} /></Suspense>}
      {/* Its room is held while it comes, so the page under it doesn't jump. */}
      {isDesktopApp() && <Suspense fallback={<div className="h-13" />}><TabBar name={person.name} photoUrl={person.photoUrl} navigate={nav} /></Suspense>}
      <UndoShortcut />
      {currentPage !== 'home' && <EdgeBack />}
      <DailyResetManager />
      {role === 'owner' && <GoldPriceRefresher />}

      {/* The work side's data: all of it for Hamed, a guest's own part for a guest. */}
      <WorkProvider scope={role === 'owner' ? { kind: 'owner' } : { kind: 'guest', uid: user.uid, name: firstName }}>{routes}<UndoDeleteBar /><FocusTaskWatcher /><AwayAsk />{/* One window tells the news, or each would sound it. */}{!extraWindowTab() && <Notifier isOwner={role === 'owner'} />}</WorkProvider>
      <NoticeFloat onGo={nav} />
      {!extraWindowTab() && <BannerAsk />}
      {/* Fetched the first time it is asked for, and there from then on so it can animate out. */}
      <Suspense fallback={null}><SettingsDialog section={settingsAt} isOwner={role === 'owner'} person={person} /></Suspense>

      <FloatingTimer currentPage={currentPage} onNavigate={() => nav('pomodoro')} />
      {role === 'owner' && <DeviceCodeBanner user={user} />}
      {role === 'owner' && <Suspense fallback={null}><NewKeyAsk /></Suspense>}
      {role === 'owner' && <GuestCodeBanner />}
      {role === 'guest' && <GuestEntered uid={user.uid} name={firstName} />}
      {role === 'guest' && <GuestReporter uid={user.uid} name={firstName} />}
    </div>
  );
};

const App: React.FC = () => {
  const light = useLight();
  return (
    // Running light, nothing springs or slides: things are where they go at once, and only fade.
    <MotionConfig reducedMotion={light ? 'always' : 'never'}>
      <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <TooltipLayer />
        {/* With no title bar of its own, the app's window is moved by its top edge (the tab strip lies over this once signed in). */}
        {hasOverlayTitleBar() && <div data-tauri-drag-region className="fixed inset-x-0 top-0 h-7 z-30" />}
        <HistorySwipeArrow />
        {isDesktopApp() && <QuitHold />}
        <AuthProvider>
          <PomodoroProvider>
            <AppRoutes />
          </PomodoroProvider>
        </AuthProvider>
      </HashRouter>
    </MotionConfig>
  );
};

export default App;
