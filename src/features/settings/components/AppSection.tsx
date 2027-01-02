import React from 'react';
import { isDesktopApp } from '@/lib/desktopShell';
import { MacSettingsFields } from '@/ui/MacSettingsFields';
import { SettingGroup, SettingRow } from '@/ui/SettingRow';
import { IconSystem } from '@/ui/icons';
import { tr } from '@/lib/i18n';
import { CrashRows } from '@/features/settings/components/CrashRows';
import { ShortcutsGroup } from '@/features/settings/components/ShortcutsGroup';

/** The Mac app's own settings inside it (in a browser, how to keep Haus at hand), its keys, and what broke lately. The Mac
 *  app isn't offered (SPEC 0.4). */
export const AppSection: React.FC<{ isOwner: boolean }> = ({ isOwner }) => (
  <div className="flex flex-col gap-6">
    {isDesktopApp() ? (
      <SettingGroup title={tr('The Mac app')}><div className="p-4"><MacSettingsFields /></div></SettingGroup>
    ) : (
      <SettingGroup>
        <SettingRow icon={<IconSystem size={16} />} label={tr('Haus in the browser')} hint={tr('Add it to your home screen from the browser’s share menu.')} />
      </SettingGroup>
    )}
    <ShortcutsGroup />
    {isOwner && <CrashRows />}
  </div>
);
