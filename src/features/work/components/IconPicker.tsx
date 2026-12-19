import React, { useMemo, useRef, useState } from 'react';
import { drawnIconName, iconValue, searchIcons, type IconRow } from '@/domain/work/pageIcons';
import { useStoredState } from '@/lib/useStoredState';
import { IconDrawing } from '@/features/work/components/PageIcon';
import { useIconSet } from '@/features/work/components/pageIconSet';
import { useDismiss } from '@/ui/useDismiss';
import { IconSearch } from '@/ui/icons';
import { LIST_PANEL } from '@/ui/menuStyle';
import { tr } from '@/lib/i18n';

const PER_ROW = 10;
const CELL = 36;
const HEADING = 32;
const RECENT_MAX = PER_ROW * 2;

/** The groups' names and the icon each tab wears, in the order of the data file. */
const GROUPS: Record<string, { label: string; icon: string }> = {
  recent: { label: tr('Recent'), icon: 'clock' },
  people: { label: tr('People'), icon: 'smiley' },
  nature: { label: tr('Nature'), icon: 'leaf' },
  food: { label: tr('Food'), icon: 'pizza' },
  activity: { label: tr('Activity'), icon: 'soccer-ball' },
  travel: { label: tr('Travel'), icon: 'airplane' },
  objects: { label: tr('Objects'), icon: 'cube' },
  work: { label: tr('Work'), icon: 'briefcase' },
  symbols: { label: tr('Symbols'), icon: 'arrows-out-cardinal' },
  brands: { label: tr('Brands'), icon: 'circle' },
};

const isNames = (v: unknown): v is string[] => Array.isArray(v) && v.every((n) => typeof n === 'string');

/**
 * Every icon a page can take, as Notion's picker: a search, the ones used lately, then the groups, with a tab for each along
 * the bottom. "Remove" takes the page's icon away. Closes on a click outside or Escape.
 */
export const IconPicker: React.FC<{ value: string; onPick: (icon: string) => void; onClose: () => void }> = ({ value, onPick, onClose }) => {
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  useDismiss(true, onClose, [root]);
  const set = useIconSet();
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useStoredState<string[]>('haus_recent_icons', [], isNames);
  const [at, setAt] = useState('');
  const picked = drawnIconName(value);

  const sections = useMemo(() => {
    if (!set) return [];
    if (query.trim()) return [{ id: 'found', icons: searchIcons(set.icons, query) }];
    const byName = new Map(set.icons.map((icon) => [icon[0], icon]));
    return [
      { id: 'recent', icons: recent.map((name) => byName.get(name)).filter((icon): icon is IconRow => !!icon) },
      ...set.groups.map((id, group) => ({ id, icons: set.icons.filter((icon) => icon[1] === group) })),
    ].filter((section) => section.icons.length > 0);
  }, [set, query, recent]);

  const pick = (name: string) => {
    setRecent([name, ...recent.filter((n) => n !== name)].slice(0, RECENT_MAX));
    onPick(iconValue(name));
    onClose();
  };
  const sectionOf = (id: string) => scroller.current?.querySelector<HTMLElement>(`[data-group="${id}"]`);
  const jump = (id: string) => { const el = sectionOf(id); if (el) scroller.current!.scrollTop = el.offsetTop; setAt(id); };
  const onScroll = () => {
    const top = scroller.current!.scrollTop + HEADING;
    const current = [...sections].reverse().find((s) => (sectionOf(s.id)?.offsetTop ?? Infinity) <= top);
    if (current && current.id !== at) setAt(current.id);
  };
  const shownAt = at || sections[0]?.id;

  return (
    <div ref={root} role="dialog" aria-label={tr('Page icon')} className={`phone-sheet absolute top-full start-0 mt-2 z-40 w-[392px] max-w-[calc(100vw-48px)] flex flex-col gap-2 ${LIST_PANEL} shadow-[0_16px_40px_rgba(0,0,0,0.3)] !p-3`}>
      <div className="flex items-center gap-2">
        <label className="flex-1 min-w-0 flex items-center gap-2 h-9 px-3 rounded-[10px] bg-ink/6">
          <IconSearch size={16} className="shrink-0 text-ink-mute" />
          <input autoFocus dir="auto" value={query} onChange={(e) => { setQuery(e.target.value); if (scroller.current) scroller.current.scrollTop = 0; }} aria-label={tr('Search icons')} placeholder={tr('Search icons')}
            className="min-w-0 flex-1 bg-transparent outline-none font-sans-main text-[16px] text-ink placeholder:text-ink-faint" />
        </label>
        {value && <button type="button" onClick={() => { onPick(''); onClose(); }} className="h-9 px-3 rounded-[10px] font-sans-main text-[14px] text-ink-mute hover:text-ink hover:bg-ink/6">{tr('Remove')}</button>}
      </div>
      <div ref={scroller} onScroll={onScroll} className="relative h-[320px] max-sm:h-[40dvh] overflow-y-auto overscroll-contain">
        {set && sections.every((s) => s.icons.length === 0) && <p className="py-10 text-center font-sans-main text-[14px] text-ink-mute">{tr('Nothing found.')}</p>}
        {!set && <p className="py-10 text-center font-sans-main text-[14px] text-ink-mute">{tr('Loading')}</p>}
        {sections.map((section) => (
          <section key={section.id} data-group={section.id}
            // Only the sections in view are laid out and painted; the rest keep their exact height.
            style={{ contentVisibility: 'auto', containIntrinsicSize: `auto ${HEADING + Math.ceil(section.icons.length / PER_ROW) * CELL}px` }}>
            {GROUPS[section.id] && <h3 className="h-8 flex items-center px-1 font-sans-main text-[14px] font-semibold text-ink-mute">{GROUPS[section.id].label}</h3>}
            <div className="grid grid-cols-10">
              {section.icons.map(([name, , , path]) => (
                <button key={name} type="button" onClick={() => pick(name)} aria-label={name.replace(/-/g, ' ')} aria-pressed={name === picked}
                  className={`h-9 grid place-items-center rounded-[8px] text-ink-soft transition-colors hover:bg-ink/10 hover:text-ink ${name === picked ? 'bg-ink/10 text-ink' : ''}`}>
                  <IconDrawing path={path} size={22} />
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      {!query.trim() && (
        <div className="flex items-center justify-between border-t border-ink/10 pt-2">
          {sections.map((section) => (
            <button key={section.id} type="button" onClick={() => jump(section.id)} aria-label={GROUPS[section.id].label} data-tip={GROUPS[section.id].label} aria-pressed={shownAt === section.id}
              className={`w-8 h-8 grid place-items-center rounded-[8px] transition-colors hover:text-ink ${shownAt === section.id ? 'bg-ink/10 text-ink' : 'text-ink-mute'}`}>
              <IconDrawing path={set?.path(GROUPS[section.id].icon)} size={18} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
