import React, { useState } from 'react';
import { Choices, isWritten, Label, Next, Words, WriteBox } from '@/features/drill/parts';
import type { ReviewQuestion } from '@/domain/drill/tools';
import type { Tool } from '@/domain/drill/types';

/**
 * An older tool, due again, in a situation he hasn't seen: he picks which of four tools fits and says why in a line; then
 * whether he was right, and how it fits. Telling near tools apart is the point, so the wrong options are its neighbours.
 */
export const ReviewStep: React.FC<{ tool: Tool; question: ReviewQuestion; onDone: (right: boolean) => void }> = ({ tool, question, onDone }) => {
  const [pick, setPick] = useState<string | null>(null);
  const [why, setWhy] = useState('');
  const [shown, setShown] = useState(false);
  const right = pick === tool.id;
  const ready = pick !== null && isWritten(why, 6);

  return (
    <form className="flex flex-col gap-6" onSubmit={(e) => { e.preventDefault(); if (ready) setShown(true); }}>
      <div className="flex flex-col gap-2 bg-ink/5 rounded-box px-4 py-4">
        <Label>الموقف</Label>
        <Words text={question.situation.text} />
      </div>
      <div className="flex flex-col gap-2">
        <Label>أنهي أداة شغالة هنا؟</Label>
        <Choices label="أنهي أداة شغالة هنا؟" options={question.options.map((t) => ({ value: t.id, label: t.name }))} value={pick} onChange={setPick} disabled={shown} />
      </div>
      {!shown && <WriteBox label="ليه؟ في سطر." value={why} onChange={setWhy} rows={2} />}
      {!shown && <Next submit disabled={!ready}>شوف</Next>}
      {shown && (
        <section className="flex flex-col gap-4" aria-live="polite">
          <p className={`text-[24px] font-bold ${right ? 'text-forest' : 'text-rust'}`}>{right ? 'صح' : `دي «${tool.name}»`}</p>
          <Words text={question.situation.why} className="text-ink/80" />
          <p className="text-[16px] text-ink/50">{right ? 'هترجعلك بعد فترة أطول.' : 'هترجعلك بكرة.'}</p>
          <Next onClick={() => onDone(right)}>كمّل</Next>
        </section>
      )}
    </form>
  );
};
