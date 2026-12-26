import { useLight } from '@/lib/performanceMode';
import React, { useState } from 'react';
import { IconButton } from '@/ui/Button';
import { IconSnow } from '@/ui/icons';
import { setSnow, snowSeason, useSnow } from '@/lib/snowChoice';
import { isDesktopApp } from '@/lib/desktopShell';
import { NoticeBell } from '@/shared/notices/NoticeBell';
import { ProfileButton } from '@/shared/account/ProfileButton';
import { GreetingLine } from '@/features/home/components/GreetingLine';
import type { GreetingParts } from '@/features/home/useGreeting';
import { tr } from '@/lib/i18n';

// On a phone it keeps its height while the greeting steps aside for an open bell.
const HEADER = 'w-full max-w-page mx-auto mb-6 md:mb-12 lg:mb-16 flex flex-row items-center justify-between gap-4 border-b border-ink/10 pb-4 md:pb-6 max-sm:min-h-20';

export const HomeHeader: React.FC<{
  greeting: GreetingParts;
  onNameClick: () => void;
  /** The picture to show (null: the first letter). */
  photoUrl: string | null;
  name: string;
  /** Where a button or a notification leads. */
  onGo: (to: string) => void;
}> = ({ greeting, onNameClick, photoUrl, name, onGo }) => {
  const snowing = useSnow();
  const light = useLight();
  // While the bell is open on a phone, the greeting steps aside for it.
  const [ringing, setRinging] = useState(false);
  return (
    <header className={HEADER}>
      <div className={ringing ? 'max-sm:invisible max-sm:absolute' : ''}>
        <GreetingLine parts={greeting} onNameClick={onNameClick} />
      </div>

      {/* One row of buttons: pressing one pushes the others (global.css `.spring-group`). */}
      <div className="spring-group ms-auto flex items-center gap-3 sm:gap-4 relative">
        {snowSeason() && !light && (
          <IconButton onClick={() => setSnow(!snowing)} className={`!w-13 !h-13 ${snowing ? '' : 'opacity-45'}`} aria-pressed={snowing} data-tip={tr('Snow')} aria-label={tr('Snow')}>
            <IconSnow size={20} />
          </IconButton>
        )}
        <NoticeBell onGo={onGo} onOpening={setRinging} />
        {/* The Mac app keeps the picture at the end of its tab strip. */}
        {!isDesktopApp() && <ProfileButton name={name} photoUrl={photoUrl} size={52} onClick={() => onGo('settings')} />}
      </div>
    </header>
  );
};
