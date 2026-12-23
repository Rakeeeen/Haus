import React from 'react';
import { sharpPhoto } from '@/domain/googlePhoto';
import { Avatar } from '@/ui/Avatar';
import { MenuRow } from '@/ui/MenuRow';
import type { SectionId, sectionsFor } from '@/features/settings/sections';
import { openSettings } from '@/lib/settingsDialog';
import { tr } from '@/lib/i18n';

type Person = { name: string; google: string; photoUrl: string | null };

/** The settings' side: who is signed in, then the sections. On a phone, a row of them across the top. */
export const SettingsNav: React.FC<{ sections: ReturnType<typeof sectionsFor>; current: SectionId; person: Person }> = ({ sections, current, person }) => (
  <aside className="flex flex-col shrink-0 md:w-60 border-b md:border-b-0 md:border-e border-ink/10 md:bg-ink/[0.02]">
    <div className="max-md:hidden flex items-center gap-3 px-4 pt-6 pb-4">
      <Avatar name={person.name} photoUrl={person.photoUrl && sharpPhoto(person.photoUrl)} size={40} />
      <span className="min-w-0 flex flex-col">
        <span dir="auto" className="truncate text-[14px] font-bold text-ink">{person.name}</span>
        <bdi dir="ltr" className="truncate text-[12px] text-ink-mute">{person.google}</bdi>
      </span>
    </div>
    <nav aria-label={tr('Settings')} className="flex md:flex-col gap-1 p-3 overflow-x-auto md:overflow-y-auto">
      {sections.map(({ id, label, icon: Mark }) => (
        <MenuRow key={id} active={id === current} onClick={() => openSettings(id)} className="max-md:!w-auto !tracking-normal normal-case !font-sans-main !text-[14px]">
          <Mark size={16} />{label}
        </MenuRow>
      ))}
    </nav>
  </aside>
);
