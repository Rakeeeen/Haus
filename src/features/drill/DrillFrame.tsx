import React from 'react';

/**
 * The session's page: one card in the middle, in Arabic, right to left. `head` sits above the card's content and
 * `foot` under the card (the skip).
 */
export const DrillFrame: React.FC<{ head?: React.ReactNode; foot?: React.ReactNode; children: React.ReactNode }> = ({ head, foot, children }) => (
  <div lang="ar" dir="rtl" className="ar min-h-screen flex flex-col items-center justify-center gap-6 px-4 py-12">
    <div className="w-full max-w-xl card flex flex-col gap-6">
      {head}
      {children}
    </div>
    {foot}
  </div>
);

/** The step's head: its name, what it is for, and a dot for each of today's steps. */
export const StepHead: React.FC<{ name: string; line: string; index: number; total: number }> = ({ name, line, index, total }) => (
  <header className="flex flex-col gap-2">
    <div className="flex items-center justify-between gap-4">
      <h1 className="text-[24px] font-bold text-ink">{name}</h1>
      <div className="flex items-center gap-2" aria-label={`الخطوة ${index + 1} من ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`size-2 rounded-full ${i < index ? 'bg-ink' : i === index ? 'bg-[var(--sepia-mark)]' : 'bg-ink/15'}`} />
        ))}
      </div>
    </div>
    <p className="text-[16px] text-ink/50">{line}</p>
  </header>
);
