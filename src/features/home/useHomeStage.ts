import { useCardSelection } from '@/features/home/useCardSelection';
import { useZenMode } from '@/features/home/useZenMode';
import { useMediaQuery } from '@/ui/useElementHeight';

/** Home's middle: which card is up, and whether it has the window (a wide screen's only: a phone's is as tall as what it holds). */
export function useHomeStage({ focusRunning, focusActive, now }: { focusRunning: boolean; focusActive: boolean; now: Date }) {
  const selection = useCardSelection({ focusRunning, now });
  const zen = useZenMode({ cardId: selection.activeCardId, focusActive, now });
  const wide = useMediaQuery('(min-width: 1024px)');
  return { selection, zen: { zenActive: wide && zen.zenActive, exitZen: zen.exitZen }, wide };
}
