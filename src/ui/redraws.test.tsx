// @vitest-environment jsdom
import { render, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Boil } from '@/ui/Sketch';
import { TASKS_ICON } from '@/ui/sketchIcons.data';

const redraws = (container: HTMLElement) => [...container.querySelectorAll('.sketch-boil')];

describe('a drawing’s line boil', () => {
  it('stands still on its first drawing, then turns through three once the others arrive', async () => {
    const { container } = render(<svg><Boil frames={TASKS_ICON.frames} /></svg>);
    expect(redraws(container)).toHaveLength(1);
    expect(redraws(container)[0].getAttribute('data-t')).toBeNull();
    await waitFor(() => expect(redraws(container)).toHaveLength(3));
    expect(redraws(container).every((frame) => frame.getAttribute('data-t'))).toBe(true);
  });
});
