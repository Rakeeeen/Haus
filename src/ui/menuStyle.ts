/** The look every list of actions shares (the right-click menu, the account menu), so they read as one system. */
export const MENU_ROW = 'w-full flex items-center justify-between gap-6 text-start px-3.5 py-2.5 rounded-full whitespace-nowrap font-mono-main text-[12px] uppercase tracking-[0.2em] font-bold transition-colors outline-none cursor-pointer disabled:opacity-35 disabled:cursor-default';
export const MENU_PANEL = 'bg-paper-dark border border-ink/14 rounded-[22px] p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.2)]';
/** A line's colours: plain, or red for the one that ends something (log out). */
export const MENU_TONE = {
  plain: 'text-ink-soft hover:bg-ink/5 hover:text-ink focus-visible:bg-ink/5',
  danger: 'text-rust hover:bg-rust/10 focus-visible:bg-rust/10',
} as const;

/**
 * A dropdown's open list and its lines, as round as the buttons that open it: a soft panel, each line a pill under the
 * pointer.
 */
export const LIST_PANEL = 'bg-paper-dark border border-ink/14 rounded-[22px] p-1.5';
export const LIST_ROW = 'w-full text-start px-3.5 py-2.5 rounded-full transition-colors hover:bg-ink/5';
