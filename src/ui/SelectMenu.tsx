import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Avatar } from '@/ui/Avatar';
import { FIELD_BOX } from '@/ui/fieldStyle';
import { ListClear } from '@/ui/ListClear';
import { listPlace } from '@/ui/listPlace';
import { PhoneBackdrop } from '@/ui/PhoneBackdrop';
import { useDismiss } from '@/ui/useDismiss';
import { LIST_PANEL, LIST_ROW } from '@/ui/menuStyle';
import { IconChevronDown as ChevronDown } from '@/ui/icons';
import { tr } from '@/lib/i18n';

/** A form's dropdowns, in the system's own style: one choice, or several. */
export interface MenuOption { value: string; label: string; photoUrl?: string | null; withAvatar?: boolean }

/** Whether `option` answers what was typed (any part of its label, ignoring case). */
const matches = (option: MenuOption, typed: string) => !typed.trim() || option.label.toLowerCase().includes(typed.trim().toLowerCase());

/** Open/closed state for a menu, closed by a click outside the field and its list, or by Escape. */
function useOpenMenu() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  useDismiss(open, () => setOpen(false), [rootRef, listRef]);
  return { open, setOpen, rootRef, listRef };
}

// One fixed height, so the field is the same size closed (a name), open (the box you type in) and with a photo in it.
const BOX = `${FIELD_BOX} rounded-full h-[52px] px-5 pe-11 text-[16px] text-start flex items-center gap-2.5 disabled:opacity-50 disabled:cursor-not-allowed`;

/**
 * The field of a dropdown: closed, it names what is chosen; open, the same place takes what you type to narrow the list
 * (a long list of projects or people is found by typing a bit of the name).
 */
const MenuField: React.FC<{
  open: boolean; disabled: boolean; ariaLabel: string; typed: string; onType: (value: string) => void; onToggle: () => void;
  onEnter: () => void; children: React.ReactNode;
}> = ({ open, disabled, ariaLabel, typed, onType, onToggle, onEnter, children }) => (
  <div className="relative">
    {open ? (
      <div className={`${BOX} border-ink`}>
        <input
          autoFocus
          dir="auto"
          value={typed}
          aria-label={ariaLabel}
          placeholder={tr('Type to find…')}
          onChange={(e) => onType(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); onEnter(); } }}
          className="w-full bg-transparent outline-none text-[16px] placeholder:text-ink-faint"
        />
      </div>
    ) : (
      <button type="button" disabled={disabled} aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={false} onClick={onToggle} className={BOX}>
        {children}
      </button>
    )}
    <button
      type="button"
      tabIndex={-1}
      aria-hidden
      disabled={disabled}
      onClick={onToggle}
      className={`absolute end-0 top-0 h-full flex items-center justify-center text-ink-mute disabled:opacity-50 w-11`}
    >
      <ChevronDown size={14} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
    </button>
  </div>
);

/** The tallest a list gets (24rem); less where the window has less room for it. */
const LIST_MAX = 384;
const LIST = `z-[10000] overflow-y-auto ${LIST_PANEL} shadow-[0_12px_32px_rgba(0,0,0,0.18)]`;

/**
 * The open list, floating over the page from the field's position (see `listPlace`: below it, as tall as the room there). It is not part
 * of the form's own layout, so opening it never makes a form scroll or a card grow.
 */
const FloatingList: React.FC<{ anchor: React.RefObject<HTMLDivElement>; listRef: React.RefObject<HTMLUListElement>; onClose: () => void; multi?: boolean; children: React.ReactNode }> = ({ anchor, listRef, onClose, multi = false, children }) => {
  const [at, setAt] = useState<{ left: number; top: number; width: number; maxHeight: number } | null>(null);
  useLayoutEffect(() => {
    const place = () => {
      const r = anchor.current?.getBoundingClientRect();
      if (!r) return;
      // The list's whole height, whatever it has been cut to so far (2 for its border).
      const content = listRef.current ? listRef.current.scrollHeight + 2 : 240;
      const next = { left: r.left, width: r.width, ...listPlace(r, content, window.innerHeight, LIST_MAX) };
      // Only when it has actually moved: setting state on every render would never settle.
      setAt((prev) => (prev && prev.left === next.left && prev.top === next.top && prev.width === next.width && prev.maxHeight === next.maxHeight ? prev : next));
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  });
  return createPortal(
    <>
    <PhoneBackdrop onClose={onClose} />
    <ul
      ref={listRef}
      role="listbox"
      aria-multiselectable={multi || undefined}
      className={`${LIST} phone-sheet fixed`}
      style={{ left: at?.left ?? 0, top: at?.top ?? 0, width: at?.width ?? 0, maxHeight: at?.maxHeight ?? LIST_MAX, visibility: at ? 'visible' : 'hidden' }}
    >
      {children}
    </ul>
    </>,
    document.body,
  );
};
const ROW = `${LIST_ROW} flex items-center gap-2.5 font-mono-main text-[14px]`;

/** A form dropdown in the system's own style (never the browser's): a short list that scrolls inside itself, and is found by typing. */
export const SelectMenu: React.FC<{
  options: readonly MenuOption[]; value: string; onChange: (value: string) => void; disabled?: boolean; ariaLabel: string;
}> = ({ options, value, onChange, disabled = false, ariaLabel }) => {
  const { open, setOpen, rootRef, listRef } = useOpenMenu();
  const [typed, setTyped] = useState('');
  const current = options.find((o) => o.value === value);
  const shown = options.filter((o) => matches(o, typed));
  const pick = (v: string) => { onChange(v); setOpen(false); setTyped(''); };
  const toggle = () => { setTyped(''); setOpen(!open); };

  return (
    <div ref={rootRef} className="relative">
      <MenuField open={open} disabled={disabled} ariaLabel={ariaLabel} typed={typed} onType={setTyped} onToggle={toggle} onEnter={() => shown[0] && pick(shown[0].value)}>
        {current?.withAvatar && <Avatar name={current.label} photoUrl={current.photoUrl} size={22} />}
        <span dir="auto" className="truncate">{current?.label ?? '—'}</span>
      </MenuField>
      {open && (
        <FloatingList anchor={rootRef} listRef={listRef} onClose={() => setOpen(false)}>
          {shown.length === 0 && <li className="px-4 py-2.5 font-mono-main text-[14px] text-ink-mute">{tr('Nothing matches.')}</li>}
          {shown.map((o) => (
            <li key={o.value} role="none">
              <button role="option" aria-selected={o.value === value} type="button" onClick={() => pick(o.value)} className={`${ROW} ${o.value === value ? 'text-ink font-bold' : 'text-ink-mute'}`}>
                {o.withAvatar && <Avatar name={o.label} photoUrl={o.photoUrl} size={22} />}
                <span dir="auto" className="truncate">{o.label}</span>
              </button>
            </li>
          ))}
        </FloatingList>
      )}
    </div>
  );
};

/** Like SelectMenu, but several can be chosen: each line switches on or off, and the list stays open until you close it. */
export const SelectMulti: React.FC<{
  options: readonly MenuOption[]; values: readonly string[]; onChange: (values: string[]) => void; disabled?: boolean; ariaLabel: string; empty?: string;
}> = ({ options, values, onChange, disabled = false, ariaLabel, empty = tr('None') }) => {
  const { open, setOpen, rootRef, listRef } = useOpenMenu();
  const [typed, setTyped] = useState('');
  const chosen = options.filter((o) => values.includes(o.value));
  const shown = options.filter((o) => matches(o, typed));
  const toggleValue = (v: string) => { onChange(values.includes(v) ? values.filter((x) => x !== v) : [...values, v]); setTyped(''); };
  const toggle = () => { setTyped(''); setOpen(!open); };

  return (
    <div ref={rootRef} className="relative">
      <MenuField open={open} disabled={disabled} ariaLabel={ariaLabel} typed={typed} onType={setTyped} onToggle={toggle} onEnter={() => shown[0] && toggleValue(shown[0].value)}>
        {chosen.length === 0 ? <span className="text-ink-mute">{empty}</span> : (
          <>
            {chosen[0].withAvatar && <Avatar name={chosen[0].label} photoUrl={chosen[0].photoUrl} size={22} />}
            <span dir="auto" className="truncate">{chosen.map((o) => o.label).join(', ')}</span>
          </>
        )}
      </MenuField>
      {open && (
        <FloatingList anchor={rootRef} listRef={listRef} onClose={() => setOpen(false)} multi>
          {shown.length === 0 && <li className="px-4 py-2.5 font-mono-main text-[14px] text-ink-mute">{tr('Nothing matches.')}</li>}
          {shown.map((o) => {
            const on = values.includes(o.value);
            return (
              <li key={o.value} role="none">
                <button role="option" aria-selected={on} type="button" onClick={() => toggleValue(o.value)} className={`${ROW} ${on ? 'text-ink font-bold' : 'text-ink-mute'}`}>
                  <span aria-hidden className="shrink-0 w-4">{on ? '■' : '□'}</span>
                  {o.withAvatar && <Avatar name={o.label} photoUrl={o.photoUrl} size={22} />}
                  <span dir="auto" className="truncate">{o.label}</span>
                </button>
              </li>
            );
          })}
          {values.length > 0 && <ListClear onClear={() => onChange([])} />}
        </FloatingList>
      )}
    </div>
  );
};
