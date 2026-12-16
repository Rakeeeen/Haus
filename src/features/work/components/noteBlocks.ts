import type React from 'react';
import type { Editor, Range } from '@tiptap/core';
import { isRtl } from '@/lib/lang';
import { tr } from '@/lib/i18n';
import {
  IconBold, IconChecklist, IconCode, IconDivider, IconHeading1, IconHeading2, IconHeading3, IconItalic, IconListBullet,
  IconListBulletRtl, IconListNumber, IconListNumberRtl, IconPage, IconQuote, IconStrike, IconTable, IconText,
} from '@/ui/icons';
import type { HostRef } from '@/features/work/components/pageLinkNode';

type Icon = React.FC<{ size?: number; className?: string }>;

/** A block the "/" menu can turn the line into: its name, a line on what it is, its icon, and how it is made. */
export interface NoteBlock { title: string; hint: string; Icon: Icon; run: (editor: Editor, range: Range) => void }

/** A switch on the toolbar: whether it is on where the cursor stands, and what pressing it does. */
export interface NoteTool { label: string; Icon: Icon; isActive: (editor: Editor) => boolean; run: (editor: Editor) => void }

// A list's marks stand at the start of the line: on the right in Arabic.
const rtl = isRtl();
const ListBullet = rtl ? IconListBulletRtl : IconListBullet;
const ListNumber = rtl ? IconListNumberRtl : IconListNumber;
/** A new table: three by three, the first row its heading, as Notion makes one. */
const TABLE = { rows: 3, cols: 3, withHeaderRow: true } as const;

export const NOTE_BLOCKS: readonly NoteBlock[] = [
  { title: tr('Text'), hint: tr('Plain paragraph'), Icon: IconText, run: (e, r) => e.chain().focus().deleteRange(r).setParagraph().run() },
  { title: tr('Heading {n}', { n: 1 }), hint: tr('Big title'), Icon: IconHeading1, run: (e, r) => e.chain().focus().deleteRange(r).setNode('heading', { level: 1 }).run() },
  { title: tr('Heading {n}', { n: 2 }), hint: tr('Section'), Icon: IconHeading2, run: (e, r) => e.chain().focus().deleteRange(r).setNode('heading', { level: 2 }).run() },
  { title: tr('Heading {n}', { n: 3 }), hint: tr('Small section'), Icon: IconHeading3, run: (e, r) => e.chain().focus().deleteRange(r).setNode('heading', { level: 3 }).run() },
  { title: tr('Bulleted list'), hint: tr('A list with dots'), Icon: ListBullet, run: (e, r) => e.chain().focus().deleteRange(r).toggleBulletList().run() },
  { title: tr('Numbered list'), hint: tr('A list with numbers'), Icon: ListNumber, run: (e, r) => e.chain().focus().deleteRange(r).toggleOrderedList().run() },
  { title: tr('To-do list'), hint: tr('Things to tick'), Icon: IconChecklist, run: (e, r) => e.chain().focus().deleteRange(r).toggleTaskList().run() },
  { title: tr('Table'), hint: tr('Rows and columns'), Icon: IconTable, run: (e, r) => e.chain().focus().deleteRange(r).insertTable(TABLE).run() },
  { title: tr('Quote'), hint: tr('Set a passage apart'), Icon: IconQuote, run: (e, r) => e.chain().focus().deleteRange(r).toggleBlockquote().run() },
  { title: tr('Code'), hint: tr('Monospace block'), Icon: IconCode, run: (e, r) => e.chain().focus().deleteRange(r).toggleCodeBlock().run() },
  { title: tr('Divider'), hint: tr('A line across the page'), Icon: IconDivider, run: (e, r) => e.chain().focus().deleteRange(r).setHorizontalRule().run() },
];

/** What the little menu over selected text offers: the marks, as Notion's does. */
export const SELECTION_TOOLS: readonly NoteTool[] = [
  { label: tr('Bold'), Icon: IconBold, isActive: (e) => e.isActive('bold'), run: (e) => e.chain().focus().toggleBold().run() },
  { label: tr('Italic'), Icon: IconItalic, isActive: (e) => e.isActive('italic'), run: (e) => e.chain().focus().toggleItalic().run() },
  { label: tr('Strikethrough'), Icon: IconStrike, isActive: (e) => e.isActive('strike'), run: (e) => e.chain().focus().toggleStrike().run() },
  { label: tr('Code'), Icon: IconCode, isActive: (e) => e.isActive('code'), run: (e) => e.chain().focus().toggleCode().run() },
];

/** "Page" in the "/" menu, on a page: makes a new page inside this one, puts its block where the line was, and opens it. */
export const pageBlock = (host: HostRef): NoteBlock => ({
  title: tr('Page'), hint: tr('A page inside this one'), Icon: IconPage,
  run: (e, r) => {
    const id = host.current?.create();
    if (!id) return;
    // One step: the "/page" typed is swapped for the page's block, then the new page opens — nothing waits on the server.
    e.chain().focus().deleteRange(r).insertContent({ type: 'pageLink', attrs: { id, title: '' } }).run();
    host.current?.open(id);
  },
});
