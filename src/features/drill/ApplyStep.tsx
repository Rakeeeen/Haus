import React, { useState } from 'react';
import { isWritten, Label, Next, Words, WriteBox } from '@/features/drill/parts';
import type { ApplyTarget } from '@/domain/drill/target';
import type { Tool } from '@/domain/drill/types';

const ASK: Record<ApplyTarget['kind'], string> = {
  task: 'المهمة دي من شغلك:',
  project: 'المشروع ده من شغلك:',
  life: 'سؤال من حياتك:',
};

const subject = (t: ApplyTarget) => (t.kind === 'task' ? t.title : t.kind === 'project' ? t.name : t.prompt);

/** The tool put to work on something real: one of his own tasks or projects, or a question from his life. */
export const ApplyStep: React.FC<{ tool: Tool; target: ApplyTarget; onDone: () => void }> = ({ tool, target, onDone }) => {
  const [seen, setSeen] = useState('');
  const [first, setFirst] = useState('');
  const ready = isWritten(seen) && isWritten(first, 6);

  return (
    <form className="flex flex-col gap-6" onSubmit={(e) => { e.preventDefault(); if (ready) onDone(); }}>
      <div className="flex flex-col gap-2 bg-ink/5 rounded-box px-4 py-4">
        <Label>{tool.name}</Label>
        <Words text={tool.idea} />
      </div>
      <div className="flex flex-col gap-2">
        <Label>{ASK[target.kind]}</Label>
        <Words text={subject(target)} auto={target.kind !== 'life'} className="text-[24px] leading-10 font-bold" />
      </div>
      <WriteBox label={`لو بصيت لده بعين «${tool.name}»، إيه اللي بتشوفه؟`} value={seen} onChange={setSeen} rows={4} />
      <WriteBox label="أول خطوة هتعملها بسبب ده:" value={first} onChange={setFirst} rows={2} />
      <Next submit disabled={!ready}>تمام</Next>
    </form>
  );
};
