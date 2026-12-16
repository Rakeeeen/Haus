import React, { useState } from 'react';
import { IconSmile } from '@/ui/icons';
import { IconPicker } from '@/features/work/components/IconPicker';
import { tr } from '@/lib/i18n';

/**
 * The head of a page you write on, as Notion's: its icon (a page's; "Add icon" shows under the pointer while it has none), its
 * title as the page's heading, and under it the page's properties (`children`: `DocProperty` lines).
 */
export const DocHead: React.FC<{
  title: string;
  onTitle: (title: string) => void;
  editable?: boolean;
  /** Puts the cursor in the title (a page just made). */
  focusTitle?: boolean;
  /** A page's icon; a note has none. */
  icon?: { value: string; onChange: (icon: string) => void };
  children?: React.ReactNode;
}> = ({ title, onTitle, editable = true, focusTitle = false, icon, children }) => {
  const [picking, setPicking] = useState(false);
  return (
    <header className="group/head flex flex-col mb-8">
      {icon && (
        <div className="relative h-[72px] flex items-end">
          {icon.value ? (
            <button
              type="button" disabled={!editable} onClick={() => setPicking(true)} aria-label={tr('Page icon')}
              className="text-[56px] leading-none rounded-[12px] p-1 -ms-1 transition-colors enabled:hover:bg-ink/6"
            >{icon.value}</button>
          ) : editable && (
            <button
              type="button" onClick={() => setPicking(true)}
              className="flex items-center gap-1.5 h-8 px-2 -ms-2 rounded-[8px] font-sans-main text-[14px] text-ink-mute transition-[opacity,background-color] hover:bg-ink/6 hover:text-ink opacity-0 group-hover/head:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
            ><IconSmile size={16} />{tr('Add icon')}</button>
          )}
          {picking && <IconPicker value={icon.value} onPick={icon.onChange} onClose={() => setPicking(false)} />}
        </div>
      )}
      <input
        autoFocus={focusTitle}
        dir="auto"
        value={title}
        readOnly={!editable}
        onChange={(e) => onTitle(e.target.value)}
        placeholder={tr('Untitled')}
        aria-label={tr('Title')}
        className="note-title w-full bg-transparent outline-none font-sans-main text-4xl sm:text-5xl font-black leading-[1.4] py-1 mt-2 placeholder:text-ink-faint"
      />
      {children && <dl className="flex flex-col mt-3">{children}</dl>}
    </header>
  );
};

/** One property of a page under its title: what it is (with its mark), then its value — as a Notion page lists them. */
export const DocProperty: React.FC<{ label: string; Icon: React.FC<{ size?: number; className?: string }>; children: React.ReactNode }> = ({ label, Icon, children }) => (
  <div className="flex items-center gap-2 min-h-10">
    <dt className="w-32 sm:w-40 shrink-0 flex items-center gap-2 font-sans-main text-[16px] text-ink-mute"><Icon size={18} />{label}</dt>
    <dd className="min-w-0 w-[260px] max-w-full">{children}</dd>
  </div>
);
