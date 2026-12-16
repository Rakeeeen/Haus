/** The look every list of actions shares (the right-click menu, the account menu), so they read as one system. */
export const MENU_ROW = 'w-full flex items-center justify-between gap-6 text-start px-3.5 py-2.5 rounded-full whitespace-nowrap font-mono-main text-[12px] uppercase tracking-[0.2em] font-bold transition-colors outline-none cursor-pointer disabled:opacity-35 disabled:cursor-default';
/**
 * How a menu opens: it grows out of what opened it on a soft spring, done in about a third of a second, with a hair of
 * overshoot so it has weight; its fade is shorter, so it is legible at once. Every menu opens on it, so they feel like one
 * thing. (The page's own spring floated; a stiffer one snapped open too fast to be seen.)
 */
export const MENU_SPRING = { type: 'spring', stiffness: 380, damping: 30, mass: 1, opacity: { duration: 0.16, ease: [0.23, 1, 0.32, 1] } } as const;
/** How a menu leaves: quicker than it came, a short fade and a small shrink back towards what opened it. */
export const MENU_EXIT = { opacity: 0, scale: 0.96, transition: { duration: 0.14, ease: [0.23, 1, 0.32, 1] } } as const;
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
