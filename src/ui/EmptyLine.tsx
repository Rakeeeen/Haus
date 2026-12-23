import React from 'react';

/** What a list says when it has nothing in it. */
export const EmptyLine: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="font-mono-main text-[14px] text-ink-mute py-10 text-center">{children}</p>
);
