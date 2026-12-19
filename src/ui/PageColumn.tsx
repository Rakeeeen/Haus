import React from 'react';

/** What a screen holds under its header, in the one column every screen is laid out in. */
export const PageColumn: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <main className="w-full max-w-page mx-auto flex flex-col gap-6">{children}</main>
);
