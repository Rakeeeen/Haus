import React from 'react';
import { AppModal } from '@/ui/AppModal';
import { Button } from '@/ui/Button';
import { MAC_APP_DOWNLOAD_URL } from '@/lib/desktopShell';
import { tr } from '@/lib/i18n';

/** What installing Haus for Mac takes: macOS asks once, since the app isn't notarized by Apple (`desktop/`). */
const STEPS: readonly string[] = [
  tr('Download Haus.dmg, open it, and drag Haus into Applications.'),
  tr('Open Haus. macOS says it can’t check it — press Done.'),
  tr('In System Settings → Privacy & Security, scroll down and press Open Anyway next to Haus, then confirm.'),
  tr('That’s once. After that Haus opens as usual; to update it, use Check for Updates… in the Haus menu.'),
];

/**
 * "Install Haus for Mac" (the ⋮ menu on Home, on a Mac only): the download, and the steps macOS asks for the first time.
 * It stays open after the download starts, so the steps are there while they are done.
 */
export const MacInstallModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => (
  <AppModal isOpen={isOpen} onClose={onClose} title={tr('Haus for Mac')}>
    <ol className="flex flex-col gap-3 mb-6">
      {STEPS.map((step, index) => (
        <li key={step} className="flex gap-3 font-mono-main text-[12px] leading-relaxed text-ink-soft">
          <span className="shrink-0 w-5 h-5 rounded-full border border-ink/20 flex items-center justify-center text-[10px] text-ink">{index + 1}</span>
          <span className="pt-[2px]">{step}</span>
        </li>
      ))}
    </ol>
    <div className="spring-group flex gap-3">
      <Button tone="outline" onClick={onClose} className="flex-1">{tr('Close')}</Button>
      <Button onClick={() => { window.location.href = MAC_APP_DOWNLOAD_URL; }} className="flex-1">{tr('Download')}</Button>
    </div>
  </AppModal>
);
