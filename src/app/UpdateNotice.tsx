import React from 'react';
import { AnimatePresence } from 'framer-motion';
import { useAppUpdate } from '@/app/useAppUpdate';
import { useNewVersion } from '@/app/useNewVersion';
import { extraWindowTab, isDesktopApp } from '@/lib/desktopShell';
import { tr } from '@/lib/i18n';
import { IconRotateCcw } from '@/ui/icons';
import { SwingIn, Toast } from '@/ui/Toast';

/**
 * A newer Haus is ready: a card at the foot of the screen says so and waits to be pressed, in a browser and in the Mac app.
 * The one way to update, for the site and for the Mac app itself (which goes first: it loads the newest site anyway).
 * A phone shows nothing; it takes the new one when the app is put away (useNewVersion).
 */
export const UpdateNotice: React.FC = () => {
  const waiting = useNewVersion();
  const app = useAppUpdate();
  // Only the first window offers the app's update: one card, one press.
  const appVersion = extraWindowTab() ? null : app.version;
  const phone = window.matchMedia?.('(pointer: coarse)').matches;
  return (
    <AnimatePresence>
      {appVersion && (
        <Toast
          key="app"
          caption={tr('New update')}
          text={app.failed ? tr('The update didn’t install. Try again.') : app.busy ? tr('Updating Haus…') : tr('Haus for Mac {version}', { version: appVersion })}
          action={app.busy ? undefined : { label: tr('Update'), onClick: app.install }}
          icon={<SwingIn from={-90}><IconRotateCcw size={22} /></SwingIn>}
        />
      )}
      {!appVersion && waiting && !phone && (
        <Toast
          key="site"
          caption={tr('New update')}
          text={isDesktopApp() ? tr('Haus has a new version') : tr('Refresh the page to get it')}
          action={{ label: tr('Update'), onClick: () => window.location.reload() }}
          icon={<SwingIn from={-90}><IconRotateCcw size={22} /></SwingIn>}
        />
      )}
    </AnimatePresence>
  );
};
