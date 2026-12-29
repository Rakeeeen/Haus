// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AwayAsk } from '@/shared/focus/AwayAsk';

const timer = vi.hoisted(() => ({ away: null as { counted: number; seen: number } | null, answerAway: vi.fn() }));
vi.mock('@/data/usePomodoro', () => ({ usePomodoro: () => timer }));

describe('asking about a session left running (SPEC 6.12)', () => {
  it('is silent with nothing to ask', () => {
    render(<AwayAsk />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('asks with both figures, and takes the answer', () => {
    timer.away = { counted: 255, seen: 15 };
    render(<AwayAsk />);
    // It has to be answered: no way out that would leave the question unasked and the time lost.
    expect(screen.queryByRole('button', { name: /ESC|Close/ })).toBeNull();
    screen.getByRole('button', { name: 'Count it all' }).click();
    expect(timer.answerAway).toHaveBeenCalledWith(true);
    screen.getByRole('button', { name: 'Only what was seen' }).click();
    expect(timer.answerAway).toHaveBeenCalledWith(false);
  });
});
