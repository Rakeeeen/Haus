// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { foldToggle } from '@/features/work/components/editor/toggleMotion';

const make = () => {
  const toggle = document.createElement('div');
  toggle.innerHTML = '<div><div>line</div><p>inside</p></div>';
  const body = toggle.firstElementChild as HTMLElement;
  const runs: Array<{ onfinish: (() => void) | null; cancel: () => void }> = [];
  const animate = () => { const run = { onfinish: null, cancel: vi.fn() }; runs.push(run); return run as unknown as Animation; };
  body.animate = animate;
  Array.from(body.children).forEach((child) => { (child as HTMLElement).animate = animate; });
  return { toggle, body, runs };
};

describe('foldToggle', () => {
  it('keeps the inside drawn while closing, and lets go when it has closed', () => {
    const { toggle, body, runs } = make();
    const apply = vi.fn();
    foldToggle(toggle, body, false, apply);
    expect(apply).toHaveBeenCalledOnce();
    expect(toggle.dataset.folding).toBe('');
    expect(body.style.overflow).toBe('hidden');
    runs[0].onfinish!();
    expect(toggle.dataset.folding).toBeUndefined();
    expect(body.style.overflow).toBe('');
    expect(runs.every((run) => vi.mocked(run.cancel).mock.calls.length === 1)).toBe(true);
  });

  it('just makes the change where nothing can be animated', () => {
    const toggle = document.createElement('div');
    const body = toggle.appendChild(document.createElement('div'));
    const apply = vi.fn();
    foldToggle(toggle, body, false, apply);
    expect(apply).toHaveBeenCalledOnce();
    expect(toggle.dataset.folding).toBeUndefined();
  });
});
