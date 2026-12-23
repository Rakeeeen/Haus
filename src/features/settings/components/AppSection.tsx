import React, { useMemo, useState } from 'react';
import { offersMacInstall } from '@/domain/macInstall';
import { isDesktopApp } from '@/lib/desktopShell';
import { Button } from '@/ui/Button';
import { MacSettingsFields } from '@/ui/MacSettingsFields';
import { SettingGroup, SettingRow } from '@/ui/SettingRow';
import { IconSystem } from '@/ui/icons';
import { MacInstallModal } from '@/features/settings/components/MacInstallModal';
import { tr } from '@/lib/i18n';

/** The Mac app: its own settings inside it; in a Mac's browser, how to get it. */
export const AppSection: React.FC = () => {
  const [showing, setShowing] = useState(false);
  const offered = useMemo(() => offersMacInstall({ userAgent: navigator.userAgent, maxTouchPoints: navigator.maxTouchPoints, inApp: isDesktopApp() }), []);
  return (
    <div className="flex flex-col gap-4">
      {isDesktopApp() && <SettingGroup title={tr('The Mac app')}><div className="p-4"><MacSettingsFields /></div></SettingGroup>}
      {!isDesktopApp() && (
        <SettingGroup>
          {offered ? (
            <SettingRow icon={<IconSystem size={16} />} label={tr('Haus for Mac')} hint={tr('Haus in its own window, with tabs.')}>
              <Button size="sm" onClick={() => setShowing(true)}>{tr('Get it')}</Button>
            </SettingRow>
          ) : <SettingRow icon={<IconSystem size={16} />} label={tr('Haus in the browser')} hint={tr('Add it to your home screen from the browser’s share menu.')} />}
        </SettingGroup>
      )}
      <MacInstallModal isOpen={showing} onClose={() => setShowing(false)} />
    </div>
  );
};
