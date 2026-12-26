import React, { Suspense, useLayoutEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Home } from '@/features/home/Home';
import { SharedArea } from '@/app/SharedArea';
import { SharedToOwn, ShortToOwn } from '@/app/SharedLinks';
import { Water, Pomodoro, Finance, Health, WorkHub, Tasks, Projects, Sprints, Notes, NotePage, Pages, PageView, Activity, ProjectPage } from '@/app/pages';
import type { AuthUser } from '@/data/auth';
import { chosenNameOf } from '@/domain/access';
import { SPRING } from '@/ui/springPose';

const AnimatedPage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 15 }}
    animate={{ opacity: 1, y: 0 }}
    // The old page only fades (and quickly): AnimatePresence waits for every exit animation, and a spring to y: -15 took about half
    // a second to settle before the next page could even start. The new page still arrives on the system's spring.
    exit={{ opacity: 0, transition: { duration: 0.12, ease: 'easeOut' } }}
    transition={{ ...SPRING, opacity: { duration: 0.2 } }}
    className="w-full"
  >
    <Suspense fallback={null}>{children}</Suspense>
  </motion.div>
);

/** Every screen of someone who is in (Hamed, or a guest of Haus), and the move from one to the next. */
export const SignedInRoutes: React.FC<{
  navigate: (to: string) => void;
  user: AuthUser;
  isOwner: boolean;
  firstName: string;
  person: { name: string; email: string; photoUrl: string | null };
}> = ({ navigate, user, isOwner, firstName, person }) => {
  const chosenName = chosenNameOf(user.displayName, user.providerData?.find((p) => p.providerId === 'google.com')?.displayName);
  const viewer = { role: isOwner ? 'owner' as const : 'guest' as const, firstName, chosenName, photoUrl: user.photoURL, email: user.email };
  const work = { navigate, author: firstName, authorPhoto: user.photoURL };
  const shared = isOwner ? null : <SharedArea user={user} firstName={firstName} nothing={<Navigate to="/" replace />} />;
  const page = (screen: React.ReactNode) => <AnimatedPage>{screen}</AnimatedPage>;
  // A page is entered from its top, however far down the last one was.
  const { pathname } = useLocation();
  useLayoutEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior }); }, [pathname]);

  return (
    <AnimatePresence mode="wait">
      <Routes>
        <Route path="/" element={page(<Home navigate={navigate} viewer={viewer} />)} />
        <Route path="/water" element={page(<Water navigate={navigate} />)} />
        <Route path="/pomodoro" element={page(<Pomodoro navigate={navigate} />)} />
        {/* The work side is for everyone let in (a guest sees what is shared with them); finance is Hamed's alone. */}
        <Route path="/work" element={page(<WorkHub {...work} />)} />
        <Route path="/work/tasks" element={page(<Tasks {...work} />)} />
        <Route path="/work/projects" element={page(<Projects {...work} />)} />
        <Route path="/work/sprints" element={page(<Sprints {...work} />)} />
        <Route path="/work/projects/:id" element={page(<ProjectPage {...work} />)} />
        {isOwner && <Route path="/work/activity" element={page(<Activity navigate={navigate} />)} />}
        <Route path="/work/notes" element={page(<Notes navigate={navigate} />)} />
        <Route path="/work/notes/:id" element={page(<NotePage navigate={navigate} />)} />
        {isOwner && <Route path="/work/pages" element={page(<Pages navigate={navigate} />)} />}
        {isOwner && <Route path="/work/pages/:id" element={page(<PageView navigate={navigate} me={person} />)} />}
        <Route path="/shared/:id" element={shared ?? <SharedToOwn />} />
        <Route path="/s/:code" element={shared ?? <ShortToOwn />} />
        {isOwner && <Route path="/finance" element={page(<Finance navigate={navigate} />)} />}
        {isOwner && <Route path="/health" element={page(<Health navigate={navigate} />)} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
};
