import React, { useRef } from 'react';
import type { FocusStageState } from '@/domain/focus/stage';
import { FocusControls } from '@/features/focus/FocusControls';
import { FocusFaces } from '@/features/focus/FocusFaces';
import { FocusHeading } from '@/features/focus/FocusHeading';
import { FocusSetup } from '@/features/focus/FocusSetup';
import { useDiscardWarning } from '@/features/focus/useDiscardWarning';
import { useFootHeight } from '@/features/focus/useFootHeight';
import { useOver } from '@/ui/useOver';

/**
 * One card across the page: what is happening with what can be done along its top, the clock in its middle, and at its foot
 * what the session is on. `wide` (a session well under way) it reaches the window's foot and keeps only the clock: the rest
 * shows while the pointer is in it, the buttons then under the clock (global.css, "focus-card").
 */
export const FocusStage: React.FC<{ state: FocusStageState; wide: boolean }> = ({ state, wide }) => {
  const card = useRef<HTMLElement>(null);
  const over = useOver(card, wide);
  const height = useFootHeight(card, wide);
  // Held here, not in the buttons: they move from the header to under the clock while the dialog may be open.
  const { guard, dialog } = useDiscardWarning();
  return (
    <section ref={card} data-quiet={(wide && !over) || undefined} style={{ minHeight: height }} className="focus-card card !p-0 min-w-0 flex flex-col">
      <header className="focus-more flex flex-wrap items-center justify-between gap-4 p-6">
        <FocusHeading state={state} />
        {!wide && <FocusControls state={state} guard={guard} />}
      </header>
      <div className={`flex-1 flex flex-col items-center justify-center gap-6 px-6 ${wide ? 'py-2' : 'py-10'}`}>
        <div className={`w-full ${wide ? 'max-w-[660px]' : 'max-w-[520px]'}`}><FocusFaces size={wide ? 'full' : 'page'} /></div>
        {wide && <div className="focus-more"><FocusControls state={state} guard={guard} /></div>}
      </div>
      <div className="focus-more"><FocusSetup state={state} /></div>
      {dialog}
    </section>
  );
};
