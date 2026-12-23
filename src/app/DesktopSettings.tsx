import { useEffect, useState } from 'react';
import { AppModal } from '@/ui/AppModal';
import { MacSettingsFields } from '@/ui/MacSettingsFields';
import { onDesktopEvent } from '@/lib/desktopShell';
import { tr } from '@/lib/i18n';

/**
 * The Mac app's Settings before anyone is signed in (⌘,): "open at login" can be set from the first screen. Signed in, ⌘,
 * opens Haus's settings page, which holds the same fields.
 */
export function DesktopSettings() {
  const [open, setOpen] = useState(false);
  useEffect(() => onDesktopEvent('settings', () => setOpen(true)), []);
  return (
    <AppModal isOpen={open} onClose={() => setOpen(false)} title={tr('Settings')} maxWidth="max-w-sm">
      {open && <MacSettingsFields />}
    </AppModal>
  );
}
