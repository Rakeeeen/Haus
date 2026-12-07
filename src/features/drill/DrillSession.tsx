import React, { useEffect } from 'react';
import { ApplyStep } from '@/features/drill/ApplyStep';
import { DrillDone } from '@/features/drill/DrillDone';
import { DrillFrame, StepHead } from '@/features/drill/DrillFrame';
import { ForecastStep } from '@/features/drill/ForecastStep';
import { LearnStep } from '@/features/drill/LearnStep';
import { ReviewStep } from '@/features/drill/ReviewStep';
import { SettleStep } from '@/features/drill/SettleStep';
import { SkipHold } from '@/features/drill/SkipHold';
import { STEP_COPY } from '@/features/drill/copy';
import { useMorningDrill, type MorningDrill } from '@/features/drill/useMorningDrill';
import { WeeklyStep } from '@/features/drill/WeeklyStep';

/** Today's steps one after another, then the summary. Loaded on its own (see MorningDrillGate). */
const DrillSession: React.FC<{ onCleared: () => void }> = ({ onCleared }) => {
  const drill = useMorningDrill();
  const at = `${drill.day}:${drill.step}`;
  // each step starts at its top: the last one may have been scrolled down to its button
  useEffect(() => { window.scrollTo({ top: 0 }); }, [at]);
  if (!drill.due || !drill.step) return <DrillDone summary={drill.summary} onEnter={onCleared} />;
  const copy = STEP_COPY[drill.step];
  return (
    <DrillFrame
      head={<StepHead name={copy.name} line={copy.line} index={drill.steps.indexOf(drill.step)} total={drill.steps.length} />}
      foot={<SkipHold onSkip={() => { drill.actions.skip(); onCleared(); }} />}
    >
      <StepBody key={at} drill={drill} />
    </DrillFrame>
  );
};

const StepBody: React.FC<{ drill: MorningDrill }> = ({ drill }) => {
  const { actions: a } = drill;
  switch (drill.step) {
    case 'settle':
      return <SettleStep due={drill.toSettle} onSettle={a.settle} onDone={a.settled} />;
    case 'weekly':
      return <WeeklyStep forecasts={drill.state.forecasts} worst={drill.worst} onDone={(miss) => a.weekly(drill.worst?.id ?? null, miss)} />;
    case 'learn':
      return drill.today && <LearnStep tool={drill.today.tool} fresh={drill.today.fresh} onDone={() => a.learned(drill.today!.tool.id)} />;
    case 'apply':
      return drill.today && drill.target && <ApplyStep tool={drill.today.tool} target={drill.target} onDone={a.applied} />;
    case 'review':
      return drill.review ? <ReviewStep tool={drill.review.tool} question={drill.review.question} onDone={(right) => a.reviewed(drill.review!.tool.id, right)} /> : null;
    case 'forecast':
      return <ForecastStep gold={drill.gold} day={drill.day} onSave={a.forecast} onPass={a.passForecast} />;
    default:
      return null;
  }
};

export default DrillSession;
