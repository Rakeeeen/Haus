import React, { useEffect, useState } from 'react';
import { NAME } from '@/constants/brand';
import type { Viewer } from '@/domain/access';
import { FingerprintModal } from '@/features/home/FingerprintModal';
import { HomeHeader } from '@/features/home/HomeHeader';
import { HomeSections } from '@/features/home/HomeSections';
import { useHomeData } from '@/features/home/useHomeData';
import { useHomeGreeting } from '@/features/home/useHomeGreeting';
import { PageFrame } from '@/ui/PageFrame';
import { useNow } from '@/ui/useNow';

interface HomeProps {
  navigate: (to: string) => void;
  /** Who is looking: the owner sees everything; a guest sees no finance and is greeted by their own name. */
  viewer: Viewer;
}

/**
 * Home: the greeting line, every section a strip with one of them open as its card, and today's date. This file only wires
 * the pieces together — each has a file of its own beside it: `useHomeData`, `useHomeGreeting`, `HomeHeader`, `HomeSections`.
 */
export const Home: React.FC<HomeProps> = ({ navigate, viewer }) => {
  const now = useNow();
  useEffect(() => { document.title = NAME; }, []);
  // The year's fingerprint, opened by pressing the name in the greeting.
  const [fingerprint, setFingerprint] = useState(false);
  const data = useHomeData(viewer, now);
  const greeting = useHomeGreeting(data, viewer, now);
  return (
    <PageFrame className="relative">
      <HomeHeader
        greeting={greeting}
        onNameClick={() => setFingerprint(true)}
        photoUrl={viewer.photoUrl}
        name={viewer.chosenName ?? viewer.firstName}
        onGo={navigate}
      />
      <HomeSections data={data} viewer={viewer} now={now} navigate={navigate} />
      {data.tasks.taskMenu}
      <FingerprintModal isOpen={fingerprint} onClose={() => setFingerprint(false)} year={now.getFullYear()} currentMonth={now.getMonth()} dailyHistory={data.dailyHistory} />
    </PageFrame>
  );
};
