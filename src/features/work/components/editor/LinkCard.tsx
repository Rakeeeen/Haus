import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Editor } from '@tiptap/core';
import { Button } from '@/ui/Button';
import { LinkMenu } from '@/features/work/components/editor/LinkMenu';
import { tr } from '@/lib/i18n';

/** How long the pointer rests on a link before its card shows, and how long it has to reach the card once off both. */
const SHOW_MS = 150;
const LEAVE_MS = 250;
const WIDTH = 296;

interface Over { link: HTMLAnchorElement; left: number; bottom: number }

/** Over the link, kept inside the window. */
function placeOf(link: HTMLAnchorElement): Over {
  const box = link.getClientRects()[0] ?? link.getBoundingClientRect();
  const left = Math.max(8, Math.min(box.left + box.width / 2 - WIDTH / 2, window.innerWidth - WIDTH - 8));
  return { link, left, bottom: window.innerHeight - box.top + 6 };
}

/**
 * Over a link the pointer rests on: its address, to copy or (where the page can be written on) to change. A press on the
 * link itself still opens it. A finger has no resting place, so there is none on a phone.
 */
export const LinkCard: React.FC<{ editor: Editor; editable: boolean }> = ({ editor, editable }) => {
  const [over, setOver] = useState<Over | null>(null);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>();
  // While it is being changed it stays, wherever the pointer goes.
  const held = useRef(false);
  held.current = editing;

  const close = () => { window.clearTimeout(timer.current); setOver(null); setEditing(false); };
  const stay = () => window.clearTimeout(timer.current);
  const leave = () => {
    window.clearTimeout(timer.current);
    if (!held.current) timer.current = window.setTimeout(close, LEAVE_MS);
  };

  useEffect(() => {
    const page = editor.view.dom;
    const linkAt = (target: EventTarget | null) => (target instanceof Element ? target.closest<HTMLAnchorElement>('a[href]') : null);
    const enter = (e: PointerEvent) => {
      const link = linkAt(e.target);
      // Not over picked words: their own menu is there.
      if (e.pointerType !== 'mouse' || !link || held.current || !editor.state.selection.empty) return;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => { setCopied(false); setOver(placeOf(link)); }, SHOW_MS);
    };
    const out = (e: PointerEvent) => { if (linkAt(e.target)) leave(); };
    page.addEventListener('pointerover', enter);
    page.addEventListener('pointerout', out);
    return () => { page.removeEventListener('pointerover', enter); page.removeEventListener('pointerout', out); window.clearTimeout(timer.current); };
  }, [editor]);

  // It hangs where the link was: a scroll, Escape or a press elsewhere puts it away.
  useEffect(() => {
    if (!over) return undefined;
    const scrolled = () => { if (!held.current) close(); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    const press = (e: PointerEvent) => { if (!(e.target as Element).closest?.('[data-link-card]')) close(); };
    window.addEventListener('scroll', scrolled, true);
    window.addEventListener('keydown', key);
    window.addEventListener('pointerdown', press, true);
    return () => { window.removeEventListener('scroll', scrolled, true); window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', press, true); };
  }, [over]);

  if (!over) return null;
  const href = over.link.getAttribute('href') ?? '';
  const edit = () => {
    // The cursor goes into the link, which is what the link form works on.
    editor.commands.setTextSelection(editor.view.posAtDOM(over.link, 0) + 1);
    setEditing(true);
  };

  return createPortal(
    <div
      data-link-card="" data-no-marquee="" onPointerEnter={stay} onPointerLeave={leave}
      className="fixed z-[10] flex flex-col gap-1 p-1 rounded-box bg-paper-dark border border-ink/14 shadow-[0_8px_24px_rgb(0_0_0/0.12)]"
      style={{ left: over.left, bottom: over.bottom, width: WIDTH }}
    >
      {editing ? <LinkMenu editor={editor} onDone={close} /> : (
        <div className="flex items-center gap-1">
          <a href={href} target="_blank" rel="noopener noreferrer" dir="ltr" className="min-w-0 flex-1 truncate px-2 font-sans-main text-[14px] text-ink-mute underline underline-offset-2 hover:text-ink">{href.replace(/^(https?:\/\/(www\.)?|mailto:|tel:)/, '')}</a>
          <Button tone="ghost" size="sm" onClick={() => void navigator.clipboard.writeText(href).then(() => setCopied(true))}>{copied ? tr('Copied') : tr('Copy')}</Button>
          {editable && <Button tone="ghost" size="sm" onClick={edit}>{tr('Edit')}</Button>}
        </div>
      )}
    </div>,
    document.body,
  );
};
