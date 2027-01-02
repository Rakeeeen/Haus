import React from 'react';
import { SettingGroup, SettingRow } from '@/ui/SettingRow';
import { isDesktopApp } from '@/lib/desktopShell';
import { tr } from '@/lib/i18n';

const KEYS: ReadonlyArray<[keys: string, what: string]> = [
  ['⌘ ,', tr('Settings')],
  // Tabs are the Mac app's; a browser keeps these keys for its own.
  ...(isDesktopApp() ? [['⌘ T', tr('New tab')], ['⌘ W', tr('Close tab')], ['⌘ ⇧ T', tr('Reopen closed tab')], ['⌘ 1–9', tr('Go to a tab')]] as Array<[string, string]> : []),
  ['⌘ Z', tr('Undo')],
  ['⌘ ⇧ Z', tr('Redo')],
];

export const ShortcutsGroup: React.FC = () => (
  <SettingGroup title={tr('Shortcuts')}>
    {KEYS.map(([keys, what]) => (
      <SettingRow key={keys} label={what}>
        <kbd dir="ltr" className="font-mono-main text-[14px] px-3 py-1 rounded-lg bg-ink/6 text-ink-soft">{keys}</kbd>
      </SettingRow>
    ))}
  </SettingGroup>
);
