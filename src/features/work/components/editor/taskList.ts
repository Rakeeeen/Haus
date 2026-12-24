import { TaskList } from '@tiptap/extension-list';

/** The first line a checklist cannot hold: one that is written at the margin, is not blank and is not a box of its own. */
const PAST_THE_LIST = /^(?![ \t]|[-+*][ \t]+\[[ xX]\]|[ \t\r]*$)/m;

const reader = TaskList.config.markdownTokenizer!;

/**
 * TipTap's checklist, handed only its own lines to read. As it comes, its reader splits everything left of the page into
 * lines each time the Markdown reader asks «is this a checklist?», which it does at every block: a long page took longer
 * to open with the square of its length (270 ms for 160 thousand characters; 50 ms read this way).
 */
export const CheckList = TaskList.extend({
  markdownTokenizer: {
    ...reader,
    tokenize: (src, tokens, lexer) => {
      const end = src.search(PAST_THE_LIST);
      return reader.tokenize(end < 0 ? src : src.slice(0, end), tokens, lexer);
    },
  },
});
