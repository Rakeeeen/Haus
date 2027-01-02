import React from 'react';
import { durationLabel } from '@/domain/focus/taskTime';
import { byTask } from '@/domain/focus/today';
import type { Task } from '@/domain/work/types';
import { DayBars } from '@/features/guests/components/DayBars';
import { Lines } from '@/features/guests/components/Lines';
import { Fill, Section, Unread } from '@/features/guests/components/Section';
import type { GuestFigures } from '@/features/guests/useGuest';
import { tr } from '@/lib/i18n';

/** Their focus: today's sessions by task, then the minutes of the days before. */
export const FocusCard: React.FC<{ figures: GuestFigures; tasks: readonly Task[]; onOpenTask: (task: Task) => void }> = ({ figures, tasks, onOpenTask }) => {
  const { loading, unreadable, minutes, sessions, focusDays } = figures;
  const known = !loading && !unreadable;
  const lines = byTask(sessions).map((each) => {
    const task = tasks.find((t) => t.id === each.taskId);
    return {
      key: each.taskId ?? '', title: each.taskId ? task?.title ?? tr('A deleted task') : tr('No task'),
      note: each.lastTime, figure: durationLabel(each.minutes), onOpen: task && (() => onOpenTask(task)),
    };
  });
  return (
    <Section box title={tr('Focus today')} figure={known ? durationLabel(minutes) : undefined}>
      {unreadable && <Unread />}
      {known && (
        <>
          <Fill><Lines lines={lines} empty={tr('No sessions yet today.')} /></Fill>
          <h3 className="text-[12px] font-bold text-ink-mute">{tr('Minutes a day')}</h3>
          <DayBars days={focusDays} label={tr('Minutes a day')} say={durationLabel} />
        </>
      )}
    </Section>
  );
};
