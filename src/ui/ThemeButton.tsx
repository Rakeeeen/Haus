import React, { useSyncExternalStore } from 'react';
import { IconButton } from '@/ui/Button';
import { IconMoon, IconSun, IconSystem } from '@/ui/icons';
import { nextThemeChoice, setThemeChoice, subscribeTheme, themeChoice, type ThemeChoice } from '@/lib/theme';
import { tr } from '@/lib/i18n';

const LOOK: Record<ThemeChoice, { Icon: typeof IconSun; name: string }> = {
  light: { Icon: IconSun, name: tr('Light') },
  dark: { Icon: IconMoon, name: tr('Dark') },
  system: { Icon: IconSystem, name: tr('System') },
};

/** One button through Light → Dark → System; its icon is the one in use now. */
export const ThemeButton: React.FC<{ tone?: 'outline' | 'ghost'; className?: string }> = ({ tone, className }) => {
  const choice = useSyncExternalStore(subscribeTheme, themeChoice);
  const next = nextThemeChoice(choice);
  const { Icon, name } = LOOK[choice];
  const label = tr('Theme: {name} — switch to {next}', { name, next: LOOK[next].name });
  return (
    <IconButton tone={tone} className={className} onClick={() => setThemeChoice(next)} data-tip={label} aria-label={label}>
      <Icon size={18} />
    </IconButton>
  );
};
