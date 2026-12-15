import React from 'react';
import { useFocusRecord } from '@/data/useFocusRecord';
import { useWorkOptional } from '@/data/useWork';
import { arabicCount, SESSION } from '@/domain/arabicCount';
import { durationLabel } from '@/domain/focus/taskTime';
import { todaysSessions } from '@/domain/focus/today';
import { byLang, tr } from '@/lib/i18n';

/** Today's sessions as a row of marks, each as long as it lasted, and what they add up to. Nothing before the first. */
export const FocusToday: React.FC = () => {
  const { logs, sessions } = useFocusRecord();
  const work = useWorkOptional();
  const today = todaysSessions(logs, sessions);
  if (!today.length) return null;
  const minutes = today.reduce((sum, s) => sum + s.duration, 0);
  const count = byLang(today.length === 1 ? '1 session' : `${today.length} sessions`, arabicCount(today.length, SESSION));

  return (
    <div className="w-full max-w-[420px] flex flex-col items-center gap-3 border-t border-ink/10 pt-6">
      <ul className="flex flex-wrap justify-center gap-1">
        {today.map((s, i) => {
          const task = work?.tasks.find((t) => t.id === s.taskId)?.title;
          return (
            <li key={`${s.time}-${today.length - i}`} data-tip={[s.time, durationLabel(s.duration), task].filter(Boolean).join(' · ')}
              className="h-2 rounded-full bg-ink/70" style={{ width: Math.max(8, Math.round(s.duration * 1.2)) }} />
          );
        })}
      </ul>
      <p className="font-mono-main text-[12px] text-ink-mute">{tr('Today')} · {count} · {durationLabel(minutes)}</p>
    </div>
  );
};
