// @vitest-environment jsdom
import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { usePressHold } from '@/ui/usePressHold';
import { MIN_PRESS_MS } from '@/ui/springPose';

const Page: React.FC = () => {
  usePressHold();
  return (
    <div className="spring-group">
      <div data-testid="box"><button className="btn" data-testid="inner">Day</button></div>
      <button className="btn" data-testid="direct">Status</button>
    </div>
  );
};

describe('usePressHold', () => {
  it('marks a button that sits in a box of its own on the box too, so the row can push its neighbour', () => {
    const { getByTestId } = render(<Page />);
    fireEvent.pointerDown(getByTestId('inner'));
    expect(getByTestId('inner').hasAttribute('data-pressed')).toBe(true);
    expect(getByTestId('box').hasAttribute('data-pressed')).toBe(true);
    expect(getByTestId('direct').hasAttribute('data-pressed')).toBe(false);
  });

  it('keeps the mark for at least the minimum press time, then clears both', () => {
    vi.useFakeTimers();
    const { getByTestId } = render(<Page />);
    fireEvent.pointerDown(getByTestId('inner'));
    fireEvent.pointerUp(getByTestId('inner'));
    expect(getByTestId('box').hasAttribute('data-pressed')).toBe(true);
    act(() => { vi.advanceTimersByTime(MIN_PRESS_MS + 1); });
    expect(getByTestId('inner').hasAttribute('data-pressed')).toBe(false);
    expect(getByTestId('box').hasAttribute('data-pressed')).toBe(false);
    vi.useRealTimers();
  });

  it('marks a button that is a direct child once', () => {
    const { getByTestId } = render(<Page />);
    fireEvent.pointerDown(getByTestId('direct'));
    expect(getByTestId('direct').hasAttribute('data-pressed')).toBe(true);
    expect(getByTestId('box').hasAttribute('data-pressed')).toBe(false);
  });

  it('pushes nothing across a line break: the side where the row wraps is marked', () => {
    const { getByTestId } = render(<Page />);
    const [box, direct] = [getByTestId('box'), getByTestId('direct')];
    Object.defineProperty(direct, 'offsetTop', { value: 40 });
    fireEvent.pointerDown(direct);
    expect(direct.hasAttribute('data-edge-left')).toBe(true);
    expect(box.hasAttribute('data-edge-right')).toBe(false);
  });
});
