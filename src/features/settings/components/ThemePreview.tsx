import React from 'react';
import type { ThemeChoice } from '@/lib/theme';

// A small window in each theme's own colours, whatever theme the page is in: that is the point of a preview.
const PAGE = { light: { page: '#d8d8d8', card: '#f2f2f2', ink: '#141413' }, dark: { page: '#0a0a0a', card: '#000000', ink: '#ededed' } } as const;

const Window: React.FC<{ tone: keyof typeof PAGE }> = ({ tone }) => (
  <span className="flex flex-1 h-full flex-col gap-2 p-3" style={{ background: PAGE[tone].page }}>
    <span className="h-2 w-1/2 rounded-full" style={{ background: PAGE[tone].ink }} />
    <span className="flex-1 rounded-lg p-2" style={{ background: PAGE[tone].card }}>
      <span className="block h-1.5 w-2/3 rounded-full opacity-40" style={{ background: PAGE[tone].ink }} />
    </span>
  </span>
);

export const ThemePreview: React.FC<{ theme: ThemeChoice }> = ({ theme }) => (
  <span className="flex h-full w-full">
    {theme !== 'dark' && <Window tone="light" />}
    {theme !== 'light' && <Window tone="dark" />}
  </span>
);
