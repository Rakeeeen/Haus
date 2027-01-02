import { locale } from '@/lib/lang';
import { ListHeading } from '@/features/work/components/ListHeading';
import React from 'react';
import { parseDayKey } from '@/domain/work/tasks';
import type { Task } from '@/domain/work/types';
import { Button } from '@/ui/Button';
import { IconPlus as Plus } from '@/ui/icons';
import { tr } from '@/lib/i18n';
import { Pressable } from '@/ui/Pressable';
import { TaskTitle } from '@/shared/work/TaskTitle';

const DOTS_SHOWN = 3;

/** A phone's calendar cell: a dot for each of the day's tasks (a finished one faded). */
export const DayDots: React.FC<{ tasks: readonly Task[] }> = ({ tasks }) => (
  <span className="flex items-center gap-0.5" aria-label={tasks.length ? tr('{n} tasks', { n: tasks.length }) : undefined}>
    {tasks.slice(0, DOTS_SHOWN).map((task) => (
      <span key={task.id} className={`w-1.5 h-1.5 rounded-full ${task.status === 'doing' ? 'bg-[var(--sepia-mark)]' : task.status === 'todo' || task.status === 'hold' ? 'bg-ink' : 'bg-ink/25'}`} />
    ))}
    {tasks.length > DOTS_SHOWN && <span className="font-mono-main text-[10px] text-ink-mute">+</span>}
  </span>
);

/** The chosen day's tasks under a phone's calendar, and the way to add one to it. */
export const DayList: React.FC<{ day: string; tasks: readonly Task[]; onOpen: (task: Task) => void; onAdd: () => void }> = ({ day, tasks, onOpen, onAdd }) => (
  <div className="card !p-0 overflow-hidden">
    <ListHeading>
      {parseDayKey(day).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' })}
    </ListHeading>
    {tasks.map((task) => (
      <Pressable key={task.id} type="button" dir="auto" onClick={() => onOpen(task)}
        className={`block w-full min-h-[48px] px-5 py-3 border-b border-ink/6 text-start font-sans-main text-[16px] font-semibold leading-relaxed ${task.status === 'done' || task.status === 'dropped' ? 'line-through text-ink-faint' : ''}`}>
        <span dir="auto" className="block truncate text-start"><TaskTitle task={task} plain /></span>
      </Pressable>
    ))}
    <Button tone="ghost" size="sm" onClick={onAdd} className="m-2"><Plus size={14} /> {tr('New task')}</Button>
  </div>
);
