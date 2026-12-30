import React from 'react';
import { AppModal } from '@/ui/AppModal';
import { SettingsNav } from '@/features/settings/components/SettingsNav';
import { AccountSection } from '@/features/settings/components/AccountSection';
import { AppSection } from '@/features/settings/components/AppSection';
import { GuestsSection } from '@/features/settings/components/GuestsSection';
import { LookSection } from '@/features/settings/components/LookSection';
import { NotificationsSection } from '@/features/settings/components/NotificationsSection';
import { SecuritySection } from '@/features/settings/components/SecuritySection';
import { ShortcutsSection } from '@/features/settings/components/ShortcutsSection';
import { TrashSection } from '@/features/settings/components/TrashSection';
import { sectionsFor, type SectionId } from '@/features/settings/sections';
import { closeSettings } from '@/lib/settingsDialog';
import { Button } from '@/ui/Button';
import { tr } from '@/lib/i18n';

type Person = { name: string; email: string; google: string; photoUrl: string | null };

/** Everything that can be set, in one window over wherever you are: the sections down the side, the chosen one beside them. */
export const SettingsDialog: React.FC<{ section: string | null; isOwner: boolean; person: Person }> = ({ section, isOwner, person }) => {
  const sections = sectionsFor(isOwner);
  const current = sections.find((s) => s.id === section) ?? sections[0];
  const view: Record<SectionId, React.ReactNode> = {
    account: <AccountSection name={person.name} email={person.google} photoUrl={person.photoUrl} isOwner={isOwner} />,
    security: <SecuritySection email={person.google} isOwner={isOwner} />,
    look: <LookSection />,
    notifications: <NotificationsSection isOwner={isOwner} />,
    guests: <GuestsSection />,
    app: <AppSection isOwner={isOwner} />,
    shortcuts: <ShortcutsSection />,
    trash: <TrashSection />,
  };
  return (
    <AppModal isOpen={section !== null} onClose={closeSettings} maxWidth="max-w-4xl" raw bare>
      <div className="flex flex-col md:flex-row h-[min(720px,calc(100dvh-7rem))] md:h-[min(720px,calc(100dvh-4rem))]">
        <SettingsNav sections={sections} current={current.id} person={person} />
        <div className="flex-1 min-w-0 min-h-0 flex flex-col">
          <header className="flex items-start justify-between gap-4 px-5 sm:px-8 pt-6 pb-4">
            <div>
              <h2 className="text-[24px] font-black text-ink">{current.label}</h2>
              <p className="text-[14px] text-ink-mute">{current.about}</p>
            </div>
            <Button tone="outline" size="sm" onClick={closeSettings} className="shrink-0 max-md:hidden">ESC</Button>
            <Button tone="outline" size="sm" onClick={closeSettings} className="shrink-0 md:hidden">{tr('Close')}</Button>
          </header>
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 sm:px-8 pb-6 font-sans-main">{view[current.id]}</div>
        </div>
      </div>
    </AppModal>
  );
};
