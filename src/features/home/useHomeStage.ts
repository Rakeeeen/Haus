import { useLight } from '@/lib/performanceMode';
import { useStill } from '@/ui/useStill';
import { useEffect, useRef } from 'react';
import { useCardSelection } from '@/features/home/useCardSelection';
import { useDockTouch } from '@/features/home/useDockTouch';
import { useZenMode } from '@/features/home/useZenMode';
import { stagePose } from '@/ui/springPose';
import { useElementHeight, useMediaQuery } from '@/ui/useElementHeight';

/** Home's middle: which card is up, zen mode, how the dock and the big card sit under a finger, and the card's height. */
export function useHomeStage({ focusRunning, focusActive, now }: { focusRunning: boolean; focusActive: boolean; now: Date }) {
  const reduceMotion = useStill();
  const selection = useCardSelection({ focusRunning, now });
  const zen = useZenMode({ displayedCardId: selection.displayedCardId, focusActive, now });
  const touch = useDockTouch();
  const isLgUp = useMediaQuery('(min-width: 1024px)');
  const light = useLight();
  const still = reduceMotion || zen.zenActive;
  const stage = stagePose(still ? null : touch.stageTouch, still ? null : touch.pressedCardId ? 'press' : touch.hoveredCardId ? 'hover' : null, isLgUp);

  // The big card is as tall as the dock (and, in zen mode, as the whole column), measured, not hardcoded.
  const dockRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const dockHeight = useElementHeight(dockRef);
  // The column's height is followed only while the card fills it: it changes on every frame as the card gives the
  // room back, and each new number would draw the whole of Home again.
  const mainHeight = useElementHeight(mainRef, zen.zenActive);
  // Every mount starts with the dock unmeasured, so the first real height is a snap, not a "grows, then shrinks" on every
  // visit. Set only after that first render has committed, so zen's own height changes (well after mount) still animate.
  const heightSettledRef = useRef(false);
  useEffect(() => { if (dockHeight !== null) heightSettledRef.current = true; }, [dockHeight]);

  // Grown, the card is as tall as the column; until that is measured (a Home found grown) it only stretches, as a number
  // guessed here would be what the column then measured.
  const cardHeight = zen.zenActive ? mainHeight : (dockHeight ?? 740);
  return { selection, zen, touch, isLgUp, stage, dockRef, mainRef, cardHeight, animateHeight: heightSettledRef.current && !light };
}
