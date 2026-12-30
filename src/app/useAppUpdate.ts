import { useEffect, useState } from 'react';
import { desktopCall, isDesktopApp, onDesktopEvent } from '@/lib/desktopShell';

/**
 * A newer Mac app (not the site: `useNewVersion`). The Chromium app looks by itself and says so (`haus:update`), or is
 * asked by a window opened later; pressing installs it and opens Haus again. An older app answers neither.
 */
export function useAppUpdate() {
  const [version, setVersion] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!isDesktopApp()) return undefined;
    desktopCall<{ version: string } | null>('pending_update').then((found) => { if (found) setVersion(found.version); }).catch(() => { /* an older app has no such question */ });
    return onDesktopEvent<{ version: string }>('update', (found) => setVersion(found.version));
  }, []);

  const install = () => {
    setBusy(true);
    setFailed(false);
    desktopCall('install_update').catch(() => { setFailed(true); setBusy(false); });
  };

  return { version, busy, failed, install };
}
