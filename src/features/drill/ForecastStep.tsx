import React, { useState } from 'react';
import { DUE_CHOICES } from '@/features/drill/copy';
import { Choices, isWritten, Label, Next } from '@/features/drill/parts';
import type { ForecastEntry } from '@/features/drill/useMorningDrill';
import { addDays } from '@/domain/drill/calendar';
import { CONFIDENCES, egp, type GoldIdea } from '@/domain/drill/forecast';
import { Button } from '@/ui/Button';
import { TextInput } from '@/ui/Form';

type Props = { gold: GoldIdea | null; day: string; onSave: (f: ForecastEntry) => void; onPass: () => void };

/**
 * One forecast about something outside his hands. With a gold price in, Haus offers the gold question (it settles itself
 * a week on); he may write his own instead, or pass for today.
 */
export const ForecastStep: React.FC<Props> = ({ gold, day, onSave, onPass }) => {
  const [own, setOwn] = useState(!gold);
  return own || !gold
    ? <OwnForecast day={day} onSave={onSave} onPass={onPass} onGold={gold ? () => setOwn(false) : null} />
    : <GoldForecast idea={gold} onSave={onSave} onPass={onPass} onOwn={() => setOwn(true)} />;
};

const Confidence: React.FC<{ value: number | null; onChange: (p: number) => void }> = ({ value, onChange }) => (
  <div className="flex flex-col gap-2">
    <Label>متأكد قد إيه إنه هيحصل؟ (أقل من 50% يعني متوقع إنه مايحصلش)</Label>
    <Choices label="متأكد قد إيه" options={CONFIDENCES.map((c) => ({ value: c, label: `${c}%` }))} value={value} onChange={onChange} />
  </div>
);

const GoldForecast: React.FC<{ idea: GoldIdea; onSave: Props['onSave']; onPass: () => void; onOwn: () => void }> = ({ idea, onSave, onPass, onOwn }) => {
  const [p, setP] = useState<number | null>(null);
  const save = () => p !== null && onSave({ text: idea.text, p, due: idea.due, gold: { line: idea.line, start: idea.start } });
  return (
    <form className="flex flex-col gap-6" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className="flex flex-col gap-2 bg-ink/5 rounded-box px-4 py-4">
        <Label>
          الجرام عيار 21 النهارده <bdi className="font-mono-main">{egp(idea.start)}</bdi> جنيه. السيستم هيحكم لوحده بالسعر يوم ميعاده.
        </Label>
        <p className="text-[18px] leading-8 text-ink">{idea.text}؟</p>
      </div>
      <Confidence value={p} onChange={setP} />
      <div className="flex flex-wrap items-center gap-4">
        <Next submit disabled={p === null}>سجّل التوقع</Next>
        <Button tone="ghost" onClick={onOwn}>اكتب توقع بنفسك</Button>
        <Button tone="ghost" onClick={onPass}>مفيش توقع النهارده</Button>
      </div>
    </form>
  );
};

const OwnForecast: React.FC<{ day: string; onSave: Props['onSave']; onPass: () => void; onGold: (() => void) | null }> = ({ day, onSave, onPass, onGold }) => {
  const [text, setText] = useState('');
  const [p, setP] = useState<number | null>(null);
  const [due, setDue] = useState<string | null>(null);
  const dues = DUE_CHOICES.map((c) => ({ value: addDays(day, c.days), label: c.label }));
  const ready = isWritten(text, 8) && p !== null && due !== null;
  const save = () => ready && onSave({ text, p, due });

  return (
    <form className="flex flex-col gap-6" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <label className="flex flex-col gap-2">
        <span className="text-[16px] text-ink/60">حاجة مش في إيدك هتتعرف قريب:</span>
        <TextInput font="sans" dir="auto" value={text} onChange={(e) => setText(e.target.value)} placeholder="العميل هيرد قبل الخميس / البوست هيعدّي 1000 مشاهدة / الاجتماع هيتأجل" className="ar text-[16px]" />
        <span className="text-[14px] leading-6 text-ink/40">مش مهمة هتعملها انت: لو النتيجة في إيدك، التوقع بيقيس عزيمتك مش حكمك.</span>
      </label>
      <Confidence value={p} onChange={setP} />
      <div className="flex flex-col gap-2">
        <Label>هيتعرف إمتى؟ هرجعهولك الصبح ده.</Label>
        <Choices label="هيتعرف إمتى" options={dues} value={due} onChange={setDue} />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Next submit disabled={!ready}>سجّل التوقع</Next>
        {onGold && <Button tone="ghost" onClick={onGold}>ارجع لتوقع الدهب</Button>}
        <Button tone="ghost" onClick={onPass}>مفيش توقع النهارده</Button>
      </div>
    </form>
  );
};
