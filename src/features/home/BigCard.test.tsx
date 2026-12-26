// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BigCard } from '@/features/home/BigCard';
import { stagePose } from '@/ui/springPose';

const touch = { stageTouch: null, hoveredCardId: null, pressedCardId: null, setStageTouch: () => {}, setHoveredCardId: () => {}, pressCard: () => {}, releaseCard: () => {} };

describe('the big card', () => {
  it('keeps a box of its own between its height and its moving edges (WebKit restyles everything inside otherwise)', () => {
    const { container } = render(
      <BigCard stage={stagePose(null, null, true)} isLgUp height={700} animateHeight touch={touch} zenActive={false} zenEdgeArmed={false} onExitZen={() => {}} visible onOpen={() => {}}>
        x
      </BigCard>,
    );
    const card = container.querySelector('.card') as HTMLElement;
    const sized = container.firstElementChild as HTMLElement;
    expect(sized.style.height).toBe('700px');
    expect(card.parentElement).not.toBe(sized);
    expect(card.parentElement?.parentElement).toBe(sized);
  });
});
