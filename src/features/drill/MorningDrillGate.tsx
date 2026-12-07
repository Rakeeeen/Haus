import React, { lazy, Suspense, useEffect, useState } from 'react';
import { DrillFrame } from '@/features/drill/DrillFrame';
import { useDrillDue } from '@/features/drill/useDrillDue';

// The rounds and the question bank load only on a morning the drill is due.
const DrillSession = lazy(() => import('@/features/drill/DrillSession'));

const Waiting: React.FC = () => <DrillFrame><p className="text-[16px] text-ink/40">لحظة…</p></DrillFrame>;

/**
 * Hamed's first opening of the day (from 04:00) goes through the morning drill: three rounds, then Haus. Once
 * today's is done or skipped, on any device, this lets him straight through.
 */
export const MorningDrillGate: React.FC<{ onCleared: () => void }> = ({ onCleared }) => {
  const { known, due } = useDrillDue();
  /** Whether the drill was on screen this time: then finishing it shows the day's summary before Haus. */
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (!known) return;
    if (due) setEntered(true);
    else if (!entered) onCleared();
  }, [known, due, entered, onCleared]);

  if (!known || (!due && !entered)) return <Waiting />;
  return <Suspense fallback={<Waiting />}><DrillSession onCleared={onCleared} /></Suspense>;
};
