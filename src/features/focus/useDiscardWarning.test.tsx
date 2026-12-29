// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDiscardWarning } from '@/features/focus/useDiscardWarning';

const timer = vi.hoisted(() => ({ mode: 'focus' as const, timeLeft: 0, overtime: 0, focusDuration: 25 }));
vi.mock('@/data/usePomodoro', () => ({ usePomodoro: () => timer }));

const press = vi.fn();
const Probe = () => {
  const { guard, dialog } = useDiscardWarning();
  return <><button type="button" onClick={guard(press)}>start over</button>{dialog}</>;
};
const startOver = () => { render(<Probe />); fireEvent.click(screen.getByText('start over')); };

describe('useDiscardWarning (SPEC 6.5)', () => {
  beforeEach(() => { press.mockClear(); });

  it('asks before throwing away a minute or more, and only a yes does it', () => {
    timer.timeLeft = 25 * 60 - 600;
    startOver();
    expect(press).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Throw away'));
    expect(press).toHaveBeenCalledTimes(1);
  });

  it('keeps the session on a no', () => {
    timer.timeLeft = 25 * 60 - 600;
    startOver();
    fireEvent.click(screen.getByText('Keep it'));
    expect(press).not.toHaveBeenCalled();
  });

  it('does not ask when there is nothing to lose', () => {
    timer.timeLeft = 25 * 60 - 30;
    startOver();
    expect(press).toHaveBeenCalledTimes(1);
  });
});
