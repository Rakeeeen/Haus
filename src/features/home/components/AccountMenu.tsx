import React, { useSyncExternalStore } from 'react';
import { motion } from 'framer-motion';
import { Segmented } from '@/ui/Segmented';
import { SPRING } from '@/ui/springPose';
import { MENU_PANEL, MENU_ROW, MENU_TONE } from '@/ui/menuStyle';
import { IconInstallMac, IconLogOut, IconPause, IconPlay, IconUsers } from '@/ui/icons';
import { setThemeChoice, subscribeTheme, themeChoice, type ThemeChoice } from '@/lib/theme';
import { currentLang, setLang, type Lang } from '@/lib/lang';
import { tr } from '@/lib/i18n';

const THEMES: ReadonlyArray<{ value: ThemeChoice; label: string }> = [
  { value: 'light', label: tr('Light') },
  { value: 'dark', label: tr('Dark') },
  { value: 'system', label: tr('System') },
];
// Each language is named in itself, so it can be found from either side.
const LANGS: ReadonlyArray<{ value: Lang; label: string }> = [{ value: 'en', label: 'English' }, { value: 'ar', label: 'عربي' }];

const Row: React.FC<{ icon: React.ReactNode; label: string; onSelect: () => void; danger?: boolean; active?: boolean }> = ({ icon, label, onSelect, danger = false, active = false }) => (
  <button type="button" role="menuitem" onClick={onSelect} className={`${MENU_ROW} !justify-start !gap-3 ${active ? 'text-rust hover:bg-rust/10' : MENU_TONE[danger ? 'danger' : 'plain']}`}>
    <span className="shrink-0 grid place-items-center w-4">{icon}</span>
    <span className="truncate">{label}</span>
  </button>
);

const Rule = () => <div role="separator" className="my-1.5 h-px bg-ink/10" />;

/**
 * What the ⋮ beside the picture opens: how Haus looks (theme, language) on top, Hamed's guest switches, the Mac app where it
 * is offered, and logging out last, alone and in red. Every line says what it does; nothing is an unlabelled icon.
 */
export const AccountMenu: React.FC<{
  isOwner: boolean;
  paused: boolean;
  onOpenGuests: () => void;
  onTogglePause?: () => void;
  onInstallMac?: () => void;
  onLogout: () => void;
}> = ({ isOwner, paused, onOpenGuests, onTogglePause, onInstallMac, onLogout }) => {
  const theme = useSyncExternalStore(subscribeTheme, themeChoice);
  return (
    <motion.div
      role="menu"
      initial={{ opacity: 0, scale: 0.96, y: -6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: -6, transition: { duration: 0.12 } }}
      transition={{ ...SPRING, opacity: { duration: 0.15 } }}
      className={`absolute end-0 top-full mt-2 z-50 w-[272px] max-w-[calc(100vw-32px)] p-1.5 origin-top-right rtl:origin-top-left ${MENU_PANEL}`}
    >
      <div className="flex flex-col gap-2 p-1.5">
        <Segmented options={THEMES} value={theme} onChange={setThemeChoice} />
        <Segmented options={LANGS} value={currentLang()} onChange={(lang) => { if (lang !== currentLang()) setLang(lang); }} />
      </div>
      {isOwner && (
        <>
          <Rule />
          <Row icon={<IconUsers size={16} />} label={tr('Guests')} onSelect={onOpenGuests} />
          {onTogglePause && (
            <Row
              icon={paused ? <IconPlay size={16} /> : <IconPause size={16} />}
              label={paused ? tr('Resume for guests') : tr('Pause for guests')}
              onSelect={onTogglePause}
              active={paused}
            />
          )}
        </>
      )}
      {onInstallMac && <Row icon={<IconInstallMac size={16} />} label={tr('Haus for Mac')} onSelect={onInstallMac} />}
      <Rule />
      <Row icon={<IconLogOut size={16} className="rtl:-scale-x-100" />} label={tr('Log out')} onSelect={onLogout} danger />
    </motion.div>
  );
};
