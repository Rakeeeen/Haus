import React, { useEffect, useRef, useState } from 'react';
import { Extension } from '@tiptap/core';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import { TaskItem } from '@tiptap/extension-list';
import { Placeholder } from '@tiptap/extensions';
import { TableKit } from '@tiptap/extension-table';
import Suggestion, { type SuggestionProps } from '@tiptap/suggestion';
import { tr } from '@/lib/i18n';
import { NOTE_BLOCKS, pageBlock, type NoteBlock } from '@/features/work/components/noteBlocks';
import { NoteSelectionMenu } from '@/features/work/components/NoteSelectionMenu';
import { SlashMenu, type SlashMenuState as Menu } from '@/features/work/components/editor/SlashMenu';
import { LinkCard } from '@/features/work/components/editor/LinkCard';
import { BlockCanvas } from '@/features/work/components/blocks/BlockCanvas';
import { BlockPick } from '@/features/work/components/editor/blockPick';
import { CheckList } from '@/features/work/components/editor/taskList';
import { LineDirection } from '@/features/work/components/lineDirection';
import { PageLink, type PageLinkHost } from '@/features/work/components/pageLinkNode';
import { Callout } from '@/features/work/components/editor/calloutNode';
import { MarkdownPaste } from '@/features/work/components/editor/markdownPaste';
import { CommentLayer, commentKey } from '@/features/work/components/editor/commentLayer';
import { SelectionCommentButton } from '@/features/work/components/comments/SelectionCommentButton';
import type { EditorComments } from '@/features/work/useInlineComments';
import '@/styles/noteEditor.css';
import { Highlight, TextColor } from '@/features/work/components/editor/colorMarks';
import { Toggle, ToggleSummary } from '@/features/work/components/editor/toggleNode';

/**
 * The editor of a note or a page: Markdown in, Markdown out, with what Notion's has — type "/" for blocks (tables, toggles,
 * callouts, and on a page a page inside it), "# " "- " "[] " "> " (a toggle) '" ' (a quote) for the usual shortcuts, bold/italic with the keys or the little menu over a
 * selection — and each line reads in its own direction (lineDirection.ts), so Arabic and English can follow each other.
 * It is only for typing; where the text is kept and when it is saved is the page's job.
 */

const MENU_W = 288;


/**
 * `editable` false shows the page as plain reading: no cursor, no menus. `pages` (on a page) adds pages inside it: "Page" in
 * the "/" menu, and their blocks.
 */
export const NoteEditor: React.FC<{
  markdown: string; onChange: (markdown: string) => void; editable?: boolean; pages?: PageLinkHost;
  /** A page's comments (a note has none). */
  comments?: EditorComments;
}> = ({ markdown, onChange, editable = true, pages, comments }) => {
  const commentsRef = useRef<EditorComments | null>(comments ?? null);
  commentsRef.current = comments ?? null;
  // The editor is made once; the page's latest ways in are read through this.
  const host = useRef<PageLinkHost | null>(pages ?? null);
  host.current = pages ?? null;
  const lastSaved = useRef<string | null>(null);
  const blocks = useRef(pages?.create ? [NOTE_BLOCKS[0], pageBlock(host), ...NOTE_BLOCKS.slice(1)] : NOTE_BLOCKS).current;
  const [menu, setMenu] = useState<Menu | null>(null);
  // The suggestion plugin calls back from outside React; it reads the latest menu through this.
  const menuRef = useRef<Menu | null>(null);
  const show = (props: SuggestionProps<NoteBlock, NoteBlock>, selected = 0) => {
    const rect = props.clientRect?.();
    const next = props.items.length && rect
      // The menu opens from the cursor towards the page's middle: on an Arabic page, from its right.
      ? { items: props.items, selected: Math.min(selected, props.items.length - 1), left: document.documentElement.dir === 'rtl' ? rect.right - MENU_W : rect.left, top: rect.bottom + 6, command: props.command }
      : null;
    menuRef.current = next;
    setMenu(next);
  };

  const SlashCommand = useRef(Extension.create({
    name: 'slashCommand',
    addProseMirrorPlugins() {
      return [Suggestion<NoteBlock, NoteBlock>({
        editor: this.editor,
        char: '/',
        items: ({ query }) => blocks.filter((i) => i.title.toLowerCase().includes(query.toLowerCase())),
        command: ({ editor, range, props }) => props.run(editor, range),
        render: () => ({
          onStart: (props) => show(props),
          onUpdate: (props) => show(props, menuRef.current?.selected ?? 0),
          onKeyDown: ({ event }) => {
            const current = menuRef.current;
            if (!current) return false;
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              const step = event.key === 'ArrowDown' ? 1 : -1;
              const next = { ...current, selected: (current.selected + step + current.items.length) % current.items.length };
              menuRef.current = next;
              setMenu(next);
              return true;
            }
            if (event.key === 'Enter') { current.command(current.items[current.selected]); return true; }
            if (event.key === 'Escape') { menuRef.current = null; setMenu(null); return true; }
            return false;
          },
          onExit: () => { menuRef.current = null; setMenu(null); },
        }),
      })];
    },
  })).current;

  const editor = useEditor({
    extensions: [
      // A press on a link opens it (the Mac app hands it to the browser); resting on it shows its card (LinkCard), and the
      // selection menu changes it too.
      StarterKit,
      Markdown,
      MarkdownPaste,
      BlockPick,
      CheckList,
      TaskItem.configure({ nested: true }),
      TableKit.configure({ table: { resizable: false } }),
      // Also inside a toggle or a callout: an empty toggle's line says what it is.
      Placeholder.configure({
        includeChildren: true,
        placeholder: ({ node }) => (node.type.name === 'toggleSummary' ? tr('Toggle list') : tr('Write, or type / for blocks…')),
      }),
      LineDirection,
      SlashCommand,
      Toggle,
      ToggleSummary,
      Callout,
      Highlight,
      TextColor,
      ...(pages ? [PageLink.configure({ now: () => host.current })] : []),
      ...(comments ? [CommentLayer.configure({ now: () => commentsRef.current })] : []),
    ],
    editable,
    content: markdown,
    contentType: 'markdown',
    editorProps: { attributes: { class: 'note-editor', spellcheck: 'false' } },
    // Only a real change is saved: the editor reports an update while it loads the text (and when a page block's title is
    // refreshed), and saving those wrote to every page just opened — a write, and an "Edited" date that wasn't true.
    // (The blank line the editor itself puts under a toggle or a callout the first time anything happens isn't one either.)
    onCreate: ({ editor: e }) => { lastSaved.current = e.getMarkdown().trimEnd(); },
    onUpdate: ({ editor: e }) => {
      const next = e.getMarkdown().trimEnd();
      if (lastSaved.current === null || next === lastSaved.current) { lastSaved.current = next; return; }
      lastSaved.current = next;
      onChange(next);
    },
  });

  // Moving down the "/" menu with the keys scrolls it, so the line picked is always in view.
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [menu?.selected, menu?.items]);

  // Someone else's writing arrives while the page is open: it is shown unless this person is typing in it at that moment.
  useEffect(() => {
    if (!editor || editor.isFocused || markdown.trimEnd() === lastSaved.current) return;
    editor.commands.setContent(markdown, { contentType: 'markdown', emitUpdate: false });
    lastSaved.current = editor.getMarkdown().trimEnd();
  }, [editor, markdown]);

  // Comments arrive, leave and open apart from the writing: the editor is told to draw them again.
  useEffect(() => {
    if (editor) editor.view.dispatch(editor.state.tr.setMeta(commentKey, true));
  }, [editor, comments?.threads, comments?.active]);

  // Permission can arrive while the page is open.
  useEffect(() => { editor?.setEditable(editable); }, [editor, editable]);

  return (
    <div>
      {editor && editable && <NoteSelectionMenu editor={editor} comments={comments} />}
      {editor && !editable && comments?.canWrite && <SelectionCommentButton editor={editor} comments={comments} />}
      {editor && <LinkCard editor={editor} editable={editable} />}
      {editor && <BlockCanvas editor={editor}><EditorContent editor={editor} /></BlockCanvas>}
      {menu && <SlashMenu ref={list} menu={menu} width={MENU_W} />}
    </div>
  );
};
