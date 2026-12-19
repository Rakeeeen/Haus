import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { IconButton } from '@/ui/Button';
import { IconCamera as Camera, IconMoreVertical as MoreVertical } from '@/ui/icons';
import { useDismiss } from '@/ui/useDismiss';
import { AchievementRow } from '@/features/home/components/AchievementRow';
import type { GreetingParts } from '@/features/home/useGreeting';
import { offersMacInstall } from '@/domain/macInstall';
import { isDesktopApp } from '@/lib/desktopShell';
import { MacInstallModal } from '@/features/home/components/MacInstallModal';
import { AccountMenu } from '@/features/home/components/AccountMenu';
import { tr } from '@/lib/i18n';

/** The top line: the greeting (or the evening's journal line), then the profile picture and the menu. */
const AVATAR = 'push w-12 h-12 sm:w-14 sm:h-14 rounded-full group';

/**
 * The picture: a button that changes it when it can be changed, otherwise just the picture. Its round shape is a layer inside
 * it (`.push-face`), which stretches and gives way with the row's push as a button's does; the photo fills whatever that shape
 * is, growing and shrinking with it without being pulled out of proportion.
 */
const Avatar: React.FC<{ onClick?: () => void; children: React.ReactNode }> = ({ onClick, children }) => {
  const face = <span className="push-face flex items-center justify-center overflow-hidden rounded-full border border-ink bg-paper-dark">{children}</span>;
  return onClick
    ? <button type="button" onClick={onClick} aria-label={tr('Change the picture')} className={`cursor-pointer ${AVATAR}`}>{face}</button>
    : <div className={AVATAR}>{face}</div>;
};

export const HomeHeader: React.FC<{
  greeting: GreetingParts;
  greetingVisible: boolean;
  /** The evening journal line; it replaces the greeting while it shows. */
  journalEntry: string | null;
  onNameClick: () => void;
  /** The picture to show (null: the first letter), and whether a new one is uploading. */
  photoUrl: string | null;
  initial: string;
  uploading: boolean;
  /** Hamed changes his picture by pressing it; a guest has none to press (theirs is their Google photo). */
  onAvatarClick?: () => void;
  isOwner: boolean;
  onOpenGuests: () => void;
  /** Hamed's switch for pausing Haus for every guest: `paused` is its state, `onTogglePause` asks to pause (or resumes at once). */
  paused?: boolean;
  onTogglePause?: () => void;
  onLogout: () => void;
}> = ({ greeting, greetingVisible, journalEntry, onNameClick, photoUrl, initial, uploading, onAvatarClick, isOwner, onOpenGuests, paused = false, onTogglePause, onLogout }) => {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useDismiss(showMenu, () => setShowMenu(false), [menuRef]);
  // The Mac app, offered in a browser on a Mac only (domain/macInstall.ts); it opens the steps and the download.
  const offerMacApp = useMemo(() => offersMacInstall({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    inApp: isDesktopApp(),
  }), []);
  const [showMacInstall, setShowMacInstall] = useState(false);

  return (
    <header className="w-full max-w-page mx-auto mb-6 md:mb-12 lg:mb-16 flex flex-row items-center justify-between gap-4 border-b border-ink/10 pb-4 md:pb-6">
      <div>
        <h1
          className="font-sans-main text-lg sm:text-xl md:text-2xl tracking-tight select-none"
          style={{ color: 'color-mix(in srgb, var(--ink) 55%, var(--fade, transparent))', opacity: greetingVisible ? 1 : 0, transition: 'opacity 0.5s ease' }}
        >
          {journalEntry ? (
            <span className="font-light">{journalEntry}</span>
          ) : (
            <>
              {greeting.achievement && <AchievementRow achievement={greeting.achievement} />}
              <span className="font-light">{greeting.before}</span>
              <span data-origin className="font-medium cursor-pointer" onClick={onNameClick} style={{ borderBottom: '1px solid color-mix(in srgb, var(--ink) 20%, transparent)' }}>{greeting.name}</span>
              <span className="font-light">{greeting.after}</span>
            </>
          )}
        </h1>
      </div>

      {/* The picture and the ⋮ are one row of buttons: pressing either pushes the other (global.css `.spring-group`). */}
      <div className="spring-group flex items-center gap-4 relative" ref={menuRef}>
        <Avatar onClick={onAvatarClick}>
          {uploading ? (
            <div className="text-[10px] font-mono-main font-bold animate-pulse text-ink-soft text-center">{tr('Syncing')}</div>
          ) : photoUrl ? (
            <>
              <img src={photoUrl} alt={tr('Avatar')} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              {onAvatarClick && (
                <div className="absolute inset-0 bg-paper-dark/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <Camera size={14} className="text-ink" />
                </div>
              )}
            </>
          ) : (
            <span className="text-xl font-black font-sans-main text-ink-mute">{initial}</span>
          )}
        </Avatar>

        <div className="relative">
          <IconButton onClick={() => setShowMenu((v) => !v)} className="!w-12 !h-12 sm:!w-14 sm:!h-14" data-tip={tr('Menu')} aria-label={tr('Menu')}>
            <MoreVertical size={20} />
          </IconButton>

          <AnimatePresence>
            {showMenu && (
              <AccountMenu
                isOwner={isOwner}
                paused={paused}
                onOpenGuests={() => { setShowMenu(false); onOpenGuests(); }}
                onTogglePause={onTogglePause && (() => { setShowMenu(false); onTogglePause(); })}
                onInstallMac={offerMacApp ? () => { setShowMenu(false); setShowMacInstall(true); } : undefined}
                onLogout={onLogout}
              />
            )}
          </AnimatePresence>
        </div>
      </div>
      <MacInstallModal isOpen={showMacInstall} onClose={() => setShowMacInstall(false)} />
    </header>
  );
};
