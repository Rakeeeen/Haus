// The tools that write notes and pages, and the one that brings back what was deleted or written over.
import { ID, flag, object, text } from './writeKit.js';

export const noteTools = (tool) => [
  tool('haus_add_note', 'note_add', 'Writes a new quick note, or with page: true a page, in Markdown.', object({ title: text('Optional'), text: text('The note'), project: text('A project’s name'), page: flag('A page, not a quick note'), parent: text('The id of the page it goes inside') }, ['text'])),
  tool('haus_append_note', 'note_append', 'Adds text at the end of a note or page. Nothing already there is changed.', object({ id: ID('haus_notes'), text: text('What to add') }, ['id', 'text'])),
  tool('haus_update_note', 'note_update', 'Changes a note or page: title, its whole text (the old is kept, haus_restore), project, or the page it sits in.', object({ id: ID('haus_notes'), title: text('New title'), text: text('The whole new text, replacing what is there'), project: text('A project’s name, or empty for none'), parent: text('A page’s id, or empty for the top') }, ['id']), { destructive: true }),
  tool('haus_delete_note', 'note_delete', 'Deletes a note, or a page with the pages inside it. Only when he asks; say what will go first. haus_restore brings it back.', object({ id: ID('haus_notes') }, ['id']), { destructive: true }),
  tool('haus_restore', 'restore', 'Brings back what was last deleted, by him or by Claude (or the one whose id is given; haus_records "trash" lists them).', object({ id: text('The restore id a delete answered with') }, [])),
];
