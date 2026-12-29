// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AuthScreen } from '@/features/auth/components/AuthScreen';

afterEach(() => { delete (window as unknown as { __hausOverlay?: boolean }).__hausOverlay; });
const corner = () => screen.getByText('theme').parentElement!;
const show = () => render(<AuthScreen title="t" corner={<span>theme</span>}>x</AuthScreen>);

describe('the corner of a screen before the system', () => {
  it('is at the line’s end in a browser', () => {
    show();
    expect(corner().className).toContain('end-5');
  });
  // The Mac's three window buttons stand at the top left in any language; in Arabic the line's end is there too.
  it('is at the right in the Mac app, clear of the window’s buttons', () => {
    (window as unknown as { __hausOverlay: boolean }).__hausOverlay = true;
    show();
    expect(corner().className).not.toContain('end-5');
    expect(corner().style.right).toBe('1.25rem');
  });
});
