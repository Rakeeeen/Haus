import React, { useState } from 'react';
import { PageIcon } from '@/features/work/components/PageIcon';
import { IconSmile } from '@/ui/icons';
import { QuietButton } from '@/ui/QuietButton';
import { textDirection } from '@/lib/textDirection';
import { isRtl } from '@/lib/lang';
import { IconPicker } from '@/features/work/components/IconPicker';
import { tr } from '@/lib/i18n';

/**
 * The head of a page you write on: its icon (a page's) and its title, silver like every screen's and typed straight into.
 * A long title wraps; Enter goes on to the text rather than breaking the title.
 */
export const DocHead: React.FC<{
  title: string;
  onTitle: (title: string) => void;
  editable?: boolean;
  /** Puts the cursor in the title (a page just made). */
  focusTitle?: boolean;
  /** A page's icon; a note has none. */
  icon?: { value: string; onChange: (icon: string) => void };
}> = ({ title, onTitle, editable = true, focusTitle = false, icon }) => {
  const [picking, setPicking] = useState(false);
  // Told outright rather than `dir="auto"`: an empty field (or one with only digits) must start on the page's side.
  const dir = textDirection(title) ?? (isRtl() ? 'rtl' : 'ltr');
  const toText = (e: React.KeyboardEvent) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
    e.preventDefault();
    document.querySelector<HTMLElement>('.note-editor')?.focus();
  };
  return (
    <header className="flex flex-col gap-3 mb-8">
      {icon && (
        <div className="relative flex items-end">
          {icon.value ? (
            <button
              type="button" disabled={!editable} onClick={() => setPicking(true)} aria-label={tr('Page icon')}
              className="grid place-items-center w-20 h-20 -ms-2 rounded-[16px] transition-colors enabled:hover:bg-ink/6"
            ><PageIcon value={icon.value} size={64} /></button>
          ) : editable && (
            <QuietButton onClick={() => setPicking(true)} className="-ms-2"><IconSmile size={16} />{tr('Add icon')}</QuietButton>
          )}
          {picking && <IconPicker value={icon.value} onPick={icon.onChange} onClose={() => setPicking(false)} />}
        </div>
      )}
      <div className="doc-title-stack">
        {editable ? (
          <>
            <span aria-hidden dir={dir} className="doc-title text-silver">{title || '\u00A0'}</span>
            <textarea
              autoFocus={focusTitle}
              rows={1}
              dir={dir}
              value={title}
              onChange={(e) => onTitle(e.target.value.replace(/\n+/g, ' '))}
              onKeyDown={toText}
              placeholder={tr('Untitled')}
              aria-label={tr('Title')}
              spellCheck={false}
              className="doc-title resize-none overflow-hidden bg-transparent outline-none text-transparent caret-[var(--ink)] placeholder:text-ink-faint"
            />
          </>
        ) : (
          // Only read: no field at all, or a press would leave a typing cursor blinking in the title.
          <h1 dir={dir} className="doc-title text-silver">{title || tr('Untitled')}</h1>
        )}
      </div>
    </header>
  );
};
