import React, { useState } from 'react';
import { Next, Pct } from '@/features/drill/parts';
import { egp } from '@/domain/drill/forecast';
import type { Forecast } from '@/domain/drill/types';
import { Button } from '@/ui/Button';

/**
 * The forecasts whose day has come: did it happen? A gold one is already decided by the price and only shows how it went.
 * Each of his answers is kept at once; the list is the one the step opened with,
 * so a marked forecast stays on screen with its answer instead of vanishing (one marked before a reload comes back marked).
 */
export const SettleStep: React.FC<{ due: Forecast[]; onSettle: (id: string, happened: boolean) => void; onDone: () => void }> = ({ due, onSettle, onDone }) => {
  const [list] = useState(due);
  const [answers, setAnswers] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(due.filter((f) => f.outcome !== undefined).map((f) => [f.id, f.outcome as boolean])));
  const answer = (id: string, happened: boolean) => {
    setAnswers((a) => ({ ...a, [id]: happened }));
    onSettle(id, happened);
  };
  const all = list.every((f) => answers[f.id] !== undefined);

  return (
    <section className="flex flex-col gap-6">
      <ul className="flex flex-col gap-4">
        {list.map((f) => {
          const got = answers[f.id];
          const sure = f.p >= 50 ? f.p : 100 - f.p;
          const hit = got === undefined ? null : f.p >= 50 ? got : !got;
          return (
            <li key={f.id} className="flex flex-col gap-2 bg-ink/5 rounded-box px-4 py-4">
              <p dir="auto" className="text-[18px] leading-8 text-ink text-start">{f.text}</p>
              <p className="text-[16px] text-ink/50">قلت <Pct value={f.p} /> إنه هيحصل.</p>
              {f.gold?.end !== undefined && (
                <p className="text-[16px] text-ink/70">
                  السعر وصل <bdi className="font-mono-main">{egp(f.gold.end)}</bdi> جنيه، وكان <bdi className="font-mono-main">{egp(f.gold.start)}</bdi> لما توقعت.
                </p>
              )}
              {got === undefined ? (
                <div className="flex gap-2">
                  <Button tone="outline" onClick={() => answer(f.id, true)}>حصل</Button>
                  <Button tone="outline" onClick={() => answer(f.id, false)}>ماحصلش</Button>
                </div>
              ) : (
                <p className={`text-[16px] ${hit ? 'text-forest' : 'text-rust'}`} aria-live="polite">
                  {got ? 'حصل' : 'ماحصلش'}. {hit ? 'توقعك كان في محله.' : <>كنت متأكد <Pct value={sure} /> من العكس.</>}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <Next disabled={!all} onClick={onDone}>كمّل</Next>
    </section>
  );
};
