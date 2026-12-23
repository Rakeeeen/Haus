// @vitest-environment jsdom
import type React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HomeHeader } from '@/features/home/HomeHeader';

const base: React.ComponentProps<typeof HomeHeader> = {
  greeting: { id: 'g', before: 'Hello ', count: null, middle: '', name: 'Sara', after: '' },
  onNameClick: () => {}, photoUrl: 'https://example.com/me.jpg', name: 'Sara', onGo: () => {},
};

describe('the profile picture', () => {
  it('is the Google photo, and opens the settings', () => {
    const onGo = vi.fn();
    render(<HomeHeader {...base} onGo={onGo} />);
    const button = screen.getByRole('button', { name: 'Settings' });
    expect(button.querySelector('img')?.getAttribute('src')).toBe('https://example.com/me.jpg');
    fireEvent.click(button);
    expect(onGo).toHaveBeenCalledWith('settings');
  });

  it('is the first letter when the account has no photo', () => {
    render(<HomeHeader {...base} photoUrl={null} />);
    expect(screen.getByRole('button', { name: 'Settings' }).textContent).toBe('S');
  });
});
