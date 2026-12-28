import React from 'react';

/** Every part opens the same way: how he stands, said as a sentence, and what that is made of. Its one action sits beside. */
export const PanelHead: React.FC<{
  title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode;
  /** What stands before the sentence and keeps its place as the sentence changes. */
  lead?: React.ReactNode;
}> = ({ title, sub, lead, children }) => (
  <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
    {/* What leads stands by the sentence's first line: a second line under it does not move it. */}
    <div className="flex items-start gap-4 min-w-0">
      {lead && <div className="shrink-0 sm:pt-1">{lead}</div>}
      <div className="flex flex-col gap-2 min-w-0">
        <h2 className="text-[28px] sm:text-[36px] font-black leading-[1.3]">{title}</h2>
        {sub && <p className="text-[16px] leading-relaxed text-ink-mute">{sub}</p>}
      </div>
    </div>
    {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
  </header>
);
