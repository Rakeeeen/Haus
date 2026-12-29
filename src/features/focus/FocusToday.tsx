import { usePomodoro } from '@/data/usePomodoro';
import React from 'react';
import { useFocusRecord } from '@/data/useFocusRecord';
import { useWorkOptional } from '@/data/useWork';
import { arabicCount, SESSION } from '@/domain/arabicCount';
import { durationLabel } from '@/domain/focus/taskTime';
import { byTask, todaysSessions, type TaskToday } from '@/domain/focus/today';
import { shownClockTime } from '@/domain/clock';
import { byLang, tr } from '@/lib/i18n';

const said = (n: number) => byLang(n === 1 ? '1 session' : `${n} sessions`, arabicCount(n, SESSION));

/** One task's share of the day: its name and when it was last worked on, then what was spent on it. */
const TodayRow: React.FC<{ row: TaskToday; title: string }> = ({ row, title }) => (
  <li className="px-6 py-4">
    <div className="flex items-baseline justify-between gap-4">
      <span dir="auto" className="min-w-0 truncate title-fit text-start font-sans-main text-[16px] leading-6 font-bold text-ink">{title}</span>
      <span className="shrink-0 font-mono-main text-[14px] leading-6 text-ink-faint">{shownClockTime(row.lastTime)}</span>
    </div>
    <p className="font-mono-main text-[14px] leading-6 text-ink-mute">
      {durationLabel(row.minutes)}{row.sessions > 1 && ` · ${said(row.sessions)}`}
    </p>
  </li>
);

/**
 * Today's focus, task by task: a task's sessions together. The card is as tall as what it holds, and the day's total is
 * said only when there is more than one task to add up.
 */
export const FocusToday: React.FC = () => {
  const { logs, sessions } = useFocusRecord();
  const work = useWorkOptional();
  const { dayKey } = usePomodoro();
  const today = todaysSessions(logs, sessions, dayKey);
  const rows = byTask(today);
  const minutes = today.reduce((sum, s) => sum + s.duration, 0);

  return (
    <aside className="card !p-0 min-w-0 flex flex-col">
      <header className="flex items-baseline justify-between gap-4 px-6 py-4">
        <h2 className="font-sans-main text-[20px] leading-8 font-black text-ink">{tr('Today')}</h2>
        {rows.length > 1 && <p className="font-mono-main text-[14px] leading-6 text-ink-mute">{durationLabel(minutes)} · {said(today.length)}</p>}
      </header>
      {rows.length === 0 ? (
        <p className="border-t border-ink/10 p-6 text-start text-[14px] leading-6 text-ink-faint">{tr('Your sessions show here as you finish them.')}</p>
      ) : (
        <ul className="border-t border-ink/10 divide-y divide-ink/10">
          {rows.map((row) => (
            <TodayRow key={row.taskId ?? ''} row={row} title={work?.tasks.find((t) => t.id === row.taskId)?.title || tr('No task')} />
          ))}
        </ul>
      )}
    </aside>
  );
};
