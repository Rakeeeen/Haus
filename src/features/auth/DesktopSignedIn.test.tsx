// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DesktopSignedIn } from '@/features/auth/DesktopSignedIn';

describe('the last page of the Mac app’s sign-in', () => {
  it('offers to open Haus, and leaves its tab alone', () => {
    const close = vi.spyOn(window, 'close').mockImplementation(() => {});
    render(<DesktopSignedIn openUrl="http://127.0.0.1:5000/open?state=x" failed={false} />);
    expect(screen.getByRole('button', { name: 'Open Haus' })).toBeTruthy();
    expect(close).not.toHaveBeenCalled();
  });
  it('says so when the sign-in didn’t finish', () => {
    render(<DesktopSignedIn openUrl="x" failed />);
    expect(screen.getByRole('heading').textContent).toBe('Sign-in didn’t finish');
  });
});
