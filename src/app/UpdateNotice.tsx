import React from 'react';
import { AnimatePresence } from 'framer-motion';
import { useNewVersion } from '@/app/useNewVersion';
import { isDesktopApp } from '@/lib/desktopShell';
import { tr } from '@/lib/i18n';
import { IconRotateCcw } from '@/ui/icons';
import { SwingIn, Toast } from '@/ui/Toast';

/**
 * A newer Haus is ready: a card at the foot of the screen says so and waits to be pressed, in a browser and in the Mac app.
 * A phone shows nothing; it takes the new one when the app is put away (useNewVersion).
 */
export const UpdateNotice: React.FC = () => {
  const waiting = useNewVersion();
  const phone = window.matchMedia?.('(pointer: coarse)').matches;
  return (
    <AnimatePresence>
      {waiting && !phone && (
        <Toast
          caption={tr('New update')}
          text={isDesktopApp() ? tr('Haus has a new version') : tr('Refresh the page to get it')}
          action={{ label: tr('Update'), onClick: () => window.location.reload() }}
          icon={<SwingIn from={-90}><IconRotateCcw size={22} /></SwingIn>}
        />
      )}
    </AnimatePresence>
  );
};
