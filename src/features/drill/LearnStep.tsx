import React, { useState } from 'react';
import { FAMILY_NAME } from '@/features/drill/copy';
import { isWritten, Label, Next, PointsCheck, Words, WriteBox } from '@/features/drill/parts';
import type { Tool } from '@/domain/drill/types';

/**
 * The day's tool, met the way that carries furthest: two cases from different fields first, unnamed; he writes what they
 * share; only then the tool's name, how it works, and the points he ticks his own answer against.
 */
export const LearnStep: React.FC<{ tool: Tool; fresh: boolean; onDone: () => void }> = ({ tool, fresh, onDone }) => {
  const [answer, setAnswer] = useState('');
  const [shown, setShown] = useState(false);
  const [ticked, setTicked] = useState<boolean[]>(() => tool.points.map(() => false));

  if (!shown) {
    return (
      <form className="flex flex-col gap-6" onSubmit={(e) => { e.preventDefault(); if (isWritten(answer)) setShown(true); }}>
        {!fresh && <p className="text-[16px] text-ink/50">أداة شفتها قبل كده ورجعتلك. حاول تفتكرها من الحالتين.</p>}
        {tool.cases.map((c) => (
          <section key={c.field} className="flex flex-col gap-2 bg-ink/5 rounded-box px-4 py-4">
            <Label>{c.field}</Label>
            <Words text={c.story} />
          </section>
        ))}
        <WriteBox label="إيه المشترك بين الحالتين؟ إيه الطريقة اللي اشتغلت فيهم؟" value={answer} onChange={setAnswer} />
        <Next submit disabled={!isWritten(answer)}>وريني الأداة</Next>
      </form>
    );
  }

  return (
    <section className="flex flex-col gap-6" aria-live="polite">
      <div className="flex flex-col gap-2">
        <Label>اللي كتبته</Label>
        <p className="text-[16px] text-ink/80 whitespace-pre-line">{answer.trim()}</p>
      </div>
      <div className="flex flex-col gap-2">
        <Label>{FAMILY_NAME[tool.family]}</Label>
        <h2 className="text-[32px] leading-[48px] font-bold text-ink">{tool.name}</h2>
        <Words text={tool.idea} className="font-bold" />
        <Words text={tool.explain} className="text-ink/80" />
      </div>
      <PointsCheck legend="إجابتك لاحظت إيه من دول فعلًا؟ بصراحة." points={tool.points} ticked={ticked}
        onToggle={(i) => setTicked((prev) => prev.map((t, j) => (j === i ? !t : t)))} />
      <Next onClick={onDone}>طبّقها</Next>
    </section>
  );
};
