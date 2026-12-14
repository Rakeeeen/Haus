import React, { useSyncExternalStore } from 'react';
import { IconButton } from '@/ui/Button';
import { IconMoon, IconSun, IconSystem } from '@/ui/icons';
import { nextThemeChoice, setThemeChoice, subscribeTheme, themeChoice, type ThemeChoice } from '@/lib/theme';

const LOOK: Record<ThemeChoice, { Icon: typeof IconSun; name: string }> = {
  light: { Icon: IconSun, name: 'Light' },
  dark: { Icon: IconMoon, name: 'Dark' },
  system: { Icon: IconSystem, name: 'System' },
};

/** One button through Light → Dark → System; its icon is the one in use now. */
export const ThemeButton: React.FC<{ tone?: 'outline' | 'ghost'; className?: string }> = ({ tone, className }) => {
  const choice = useSyncExternalStore(subscribeTheme, themeChoice);
  const next = nextThemeChoice(choice);
  const { Icon, name } = LOOK[choice];
  const label = `Theme: ${name} — switch to ${LOOK[next].name}`;
  return (
    <IconButton tone={tone} className={className} onClick={() => setThemeChoice(next)} data-tip={label} aria-label={label}>
      <Icon size={18} />
    </IconButton>
  );
};
