/** The small heading on top of a list inside a card (a day's lines, who is here now). */
export const ListHeading: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h2 className="px-5 py-3 border-b border-ink/10 font-mono-main text-[11px] uppercase tracking-[0.2em] text-ink/40">{children}</h2>
);
