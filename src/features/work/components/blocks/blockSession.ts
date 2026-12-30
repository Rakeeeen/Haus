import type { Editor } from '@tiptap/core';
import { boxBetween, edgeScroll, gapAt, touching } from '@/domain/work/blockDrag';
import { blockElements, glideBlocks } from '@/features/work/components/blocks/blockGlide';
import { pickBlocks } from '@/features/work/components/editor/blockPick';
import { tr } from '@/lib/i18n';

/** What is drawn over the page while the pointer is down: the rectangle, the line a drop lands on, what is being carried. */
export interface Overlay { marquee: HTMLElement; line: HTMLElement; ghost: HTMLElement }

/** A press that has moved this far is a drag, not a click. */
const SLOP = 4;

/**
 * One press, followed until the pointer lifts: a rectangle picking blocks, or picked blocks carried to another place. Everything
 * that moves with the pointer is written straight to the elements (no React render per move), and the page scrolls when the
 * pointer nears its top or foot.
 */
// audit-disable-line fn-size — one drag, from press to release: its steps share the gesture
export function followPointer(editor: Editor, overlay: Overlay, press: PointerEvent, held: { mode: 'marquee' | 'drag'; picked: number[] }, done: (moved: boolean) => void): void {
  // Where the press began, on the page (not the window), so it stays put while the page scrolls under it.
  const start = { x: press.clientX + window.scrollX, y: press.clientY + window.scrollY };
  const last = { x: press.clientX, y: press.clientY };
  let moved = false;
  let frame = 0;
  let gap = 0;
  const boxes = () => blockElements(editor).map((el) => el.getBoundingClientRect());

  const drawMarquee = () => {
    const area = boxBetween({ x: start.x - window.scrollX, y: start.y - window.scrollY }, last);
    Object.assign(overlay.marquee.style, { left: `${area.left}px`, top: `${area.top}px`, width: `${area.right - area.left}px`, height: `${area.bottom - area.top}px` });
    overlay.marquee.hidden = false;
    pickBlocks(editor, [...new Set([...held.picked, ...touching(area, boxes())])].sort((a, b) => a - b));
  };

  const drawDrag = () => {
    const blocks = boxes();
    const column = editor.view.dom.getBoundingClientRect();
    gap = gapAt(last.y, blocks);
    const y = gap < blocks.length ? blocks[gap].top - 3 : blocks[blocks.length - 1].bottom + 3;
    Object.assign(overlay.line.style, { left: `${column.left}px`, width: `${column.width}px`, top: `${y}px` });
    overlay.ghost.textContent = held.picked.length > 1
      ? tr('{n} blocks', { n: held.picked.length })
      : blockElements(editor)[held.picked[0]]?.textContent?.slice(0, 40) || tr('1 block');
    overlay.ghost.style.transform = `translate3d(${last.x + 14}px, ${last.y + 14}px, 0)`;
    overlay.line.hidden = false;
    overlay.ghost.hidden = false;
    editor.view.dom.parentElement?.setAttribute('data-carrying', '');
  };

  const draw = () => (held.mode === 'marquee' ? drawMarquee() : drawDrag());
  const scroll = () => {
    const by = edgeScroll(last.y, window.innerHeight);
    if (by) { window.scrollBy(0, by); draw(); }
    frame = requestAnimationFrame(scroll);
  };

  const move = (e: PointerEvent) => {
    // Let go outside the window: no release arrived, but no button is down.
    if (e.buttons === 0) return end(true);
    last.x = e.clientX;
    last.y = e.clientY;
    if (!moved && Math.hypot(e.clientX - press.clientX, e.clientY - press.clientY) < SLOP) return;
    if (!moved) { moved = true; frame = requestAnimationFrame(scroll); }
    draw();
  };

  const end = (drop: boolean) => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    window.removeEventListener('keydown', escape, true);
    window.removeEventListener('selectstart', noSelect);
    cancelAnimationFrame(frame);
    overlay.marquee.hidden = overlay.line.hidden = overlay.ghost.hidden = true;
    editor.view.dom.parentElement?.removeAttribute('data-carrying');
    if (drop && moved && held.mode === 'drag') glideBlocks(editor, held.picked, gap);
    done(moved);
  };
  const up = () => end(true);
  // Safari starts selecting words under a drag even when the press was refused.
  const noSelect = (e: Event) => e.preventDefault();
  window.getSelection()?.removeAllRanges();
  const cancel = () => end(false);
  // Escape lets go without moving anything.
  const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); end(false); } };

  window.addEventListener('pointermove', move);
  window.addEventListener('selectstart', noSelect);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', cancel);
  window.addEventListener('keydown', escape, true);
}
