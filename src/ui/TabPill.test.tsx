// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TabPill } from '@/ui/TabPill';

const icon = () => <svg />;
const pill = (pinned: boolean) => render(
  <TabPill tab={{ id: 'a', title: 'Water', icon, pinned }} active={false} onSelect={() => {}} onMenu={() => {}} onDragStart={() => {}} />,
);
const mark = () => screen.getByRole('tab').firstElementChild!;

describe('a pinned tab', () => {
  it('holds its mark in the middle: no room kept for words, no lift to sit beside them', () => {
    pill(true);
    expect(screen.getByRole('tab').className).toContain('!pe-0');
    expect(mark().className).not.toContain('-translate-y-px');
  });
  it('is unlike a named one, whose mark is lifted beside its name', () => {
    pill(false);
    expect(mark().className).toContain('-translate-y-px');
  });
});
