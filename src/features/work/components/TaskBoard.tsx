import React, { useEffect, useMemo, useState } from 'react';
import {
  DndContext, DragOverlay, PointerSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors,
  type DragEndEvent, type DragStartEvent,
} from '@dnd-kit/core';
import { projectLabel } from '@/domain/work/projects';
import { groupByStatus, isOpen, isOverdue, dayKey, TASK_STATUSES } from '@/domain/work/tasks';
import type { Task, TaskStatus } from '@/domain/work/types';
import { Avatar } from '@/ui/Avatar';
import { AutoHeight } from '@/ui/AutoHeight';
import { Button } from '@/ui/Button';
import { IconPlus as Plus } from '@/ui/icons';
import { DoneTick } from '@/features/work/components/DoneTick';
import { SwipeRow } from '@/ui/SwipeRow';
import { PriorityChip, shortDate } from '@/features/work/components/chips';
import { BlockMark } from '@/shared/work/BlockMark';
import type { DayBlocks } from '@/shared/work/useDayBlocks';
import type { BlockPlace } from '@/domain/work/blocks';
import { tr, shownName } from '@/lib/i18n';

export interface Person { name: string; photoUrl: string | null }
/** Everyone a task is for. */
export type PersonOf = (task: Task) => Person[];

/**
 * A card, read top to bottom in the same order every time: the tick and the title, its project under the title, then one
 * line at the foot — priority and date where the line starts, the block's clock and the people where it ends.
 */
const TaskCard: React.FC<{
  task: Task; projectName: string | null; people?: Person[]; editable?: boolean;
  onOpen: () => void; onToggleDone: () => void; overlay?: boolean; onContextMenu?: (e: React.MouseEvent) => void; place?: BlockPlace | null;
}> = ({ task, projectName, people = [], editable = true, onOpen, onToggleDone, overlay = false, onContextMenu, place }) => {
  const overdue = isOverdue(task, dayKey(new Date()));
  const closed = task.status === 'done' || task.status === 'dropped';
  const names = people.map((p) => shownName(p.name)).join('، ');
  return (
    <div
      onClick={onOpen}
      onContextMenu={onContextMenu}
      className={`rounded-card border border-ink/12 bg-paper-dark p-4 text-start select-none ${overlay ? 'rotate-1' : 'hover:border-ink/35'} transition-colors`}
    >
      <div className="flex items-start gap-3">
        <span className="shrink-0 w-5 h-7 flex items-center">{editable && <DoneTick done={task.status === 'done'} onToggle={onToggleDone} />}</span>
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <p dir="auto" className={`font-sans-main text-[16px] font-bold leading-7 line-clamp-3 break-words text-start ${closed ? 'line-through text-ink-faint' : ''}`}>
            {task.title || tr('Untitled')}
          </p>
          {projectName && <span dir="auto" className="font-sans-main text-[14px] leading-6 text-ink-mute truncate text-start">{projectName}</span>}
        </div>
      </div>
      {(task.date || task.priority || place || people.length > 0) && (
        <div className="flex items-center gap-2 min-h-7 mt-3 ps-8">
          <PriorityChip priority={task.priority} />
          {task.date && <span className={`font-mono-main text-[12px] uppercase tracking-wider whitespace-nowrap ${overdue ? 'text-rust font-bold' : 'text-ink-mute'}`}>{shortDate(task.date)}</span>}
          <span className="ms-auto flex items-center gap-2 shrink-0">
            {place && <BlockMark place={place} open={isOpen(task)} />}
            {people.length > 0 && (
              <span role="img" aria-label={names} data-tip={names} className="flex items-center -space-x-1.5 rtl:space-x-reverse">
                {people.slice(0, 3).map((p, i) => <Avatar key={i} name={p.name} photoUrl={p.photoUrl} size={24} className="ring-2 ring-[var(--paper-dark)]" />)}
              </span>
            )}
          </span>
        </div>
      )}
    </div>
  );
};

const DraggableCard: React.FC<React.ComponentProps<typeof TaskCard> & { onSwipeDelete?: () => void }> = ({ onSwipeDelete, ...props }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: props.task.id, disabled: props.editable === false });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={{ transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined, opacity: isDragging ? 0 : 1, touchAction: 'manipulation' }}
    >
      {/* On the board a sideways drag already moves a card to another column, so only the trackpad's two-finger swipe deletes. */}
      <SwipeRow drag={false} enabled={!!onSwipeDelete} onDelete={() => onSwipeDelete?.()}>
        <TaskCard {...props} />
      </SwipeRow>
    </div>
  );
};

const Column: React.FC<{
  status: TaskStatus; label: string; tasks: Task[]; projectName: (id: string | null) => string | null; personOf?: PersonOf; canEdit: (task: Task) => boolean;
  onOpen: (task: Task) => void; onToggleDone: (task: Task) => void; onAdd?: (status: TaskStatus) => void;
  canDelete: (task: Task) => boolean; onDelete?: (task: Task) => void; onContextMenu?: (e: React.MouseEvent, task: Task) => void; blocks?: DayBlocks;
}> = ({ status, label, tasks, projectName, personOf, canEdit, onOpen, onToggleDone, onAdd, canDelete, onDelete, onContextMenu, blocks }) => {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col gap-2.5 rounded-card p-3 min-h-[160px] max-sm:min-h-0 transition-colors ${isOver ? 'bg-ink/8' : 'bg-ink/4'}`}
    >
      <div className="flex items-center justify-between px-1 pb-1">
        <span className="font-mono-main text-[12px] uppercase tracking-[0.2em] font-bold text-ink-mute">{label}</span>
        <span className="font-mono-main text-[12px] text-ink-mute tabular-nums">{tasks.length}</span>
      </div>
      <AutoHeight>
        <div className="flex flex-col gap-2.5">
          {tasks.map((task) => (
          <DraggableCard key={task.id} task={task} place={blocks?.placeOf(task)} projectName={projectLabel(task, projectName)} people={personOf?.(task) ?? []} editable={canEdit(task)} onOpen={() => onOpen(task)} onToggleDone={() => onToggleDone(task)} onSwipeDelete={onDelete && canDelete(task) ? () => onDelete(task) : undefined} onContextMenu={onContextMenu ? (e) => onContextMenu(e, task) : undefined} />
        ))}
        {onAdd && (
          <Button tone="ghost" size="sm" onClick={() => onAdd(status)} className="justify-start !px-2">
            <Plus size={12} /> {tr('New task')}
          </Button>
        )}
        </div>
      </AutoHeight>
    </div>
  );
};

/**
 * The tasks in columns by status. A card is dragged to another column to change its status (touch works too: press
 * and hold a moment); clicking one opens it; the tick finishes it.
 */
export const TaskBoard: React.FC<{
  tasks: readonly Task[];
  /** One day's blocks: the open columns go in their order and each card says which it is in. */
  blocks?: DayBlocks;
  projectName: (id: string | null) => string | null;
  /** Who a task is for (name and photo), shown on its card. */
  personOf?: PersonOf;
  showDropped?: boolean;
  /** Which tasks this person may move and finish (a guest's own); defaults to all. */
  canEdit?: (task: Task) => boolean;
  onOpen: (task: Task) => void;
  onMove: (task: Task, status: TaskStatus) => void;
  onToggleDone: (task: Task) => void;
  onAdd?: (status: TaskStatus) => void;
  /** A two-finger swipe left on a card deletes it (with a way back), when this says the task may be deleted. */
  canDelete?: (task: Task) => boolean;
  onDelete?: (task: Task) => void;
  /** A right click on a card (the screen's task menu). */
  onContextMenu?: (e: React.MouseEvent, task: Task) => void;
}> = ({ tasks, blocks, projectName, personOf, showDropped = false, canEdit = () => true, onOpen, onMove, onToggleDone, onAdd, canDelete = () => false, onDelete, onContextMenu }) => {
  const [dragging, setDragging] = useState<Task | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
  );
  // A dropped card goes to its new column at once, instead of waiting for the saved copy to come back (which left
  // the old card showing in its old place for a moment). It lets go when the saved task shows that status.
  const [moved, setMoved] = useState<Record<string, TaskStatus>>({});
  useEffect(() => {
    setMoved((m) => {
      const keep = Object.entries(m).filter(([id, status]) => tasks.find((t) => t.id === id && t.status !== status));
      return keep.length === Object.keys(m).length ? m : Object.fromEntries(keep);
    });
  }, [tasks]);
  const shownTasks = useMemo(() => tasks.map((t) => (moved[t.id] && moved[t.id] !== t.status ? { ...t, status: moved[t.id] } : t)), [tasks, moved]);
  const groups = groupByStatus(shownTasks);
  const columns = TASK_STATUSES.filter((s) => showDropped || s.value !== 'dropped');

  const onDragStart = (e: DragStartEvent) => setDragging(tasks.find((t) => t.id === e.active.id) ?? null);
  const onDragEnd = (e: DragEndEvent) => {
    const task = tasks.find((t) => t.id === e.active.id);
    setDragging(null);
    const to = e.over?.id as TaskStatus | undefined;
    if (task && to && to !== task.status) {
      setMoved((m) => ({ ...m, [task.id]: to }));
      onMove(task, to);
    }
  };

  return (
    <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
      <div className={`grid grid-cols-1 gap-4 ${columns.length === 5 ? 'md:grid-cols-3 lg:grid-cols-5' : 'md:grid-cols-4'}`}>
        {columns.map((c) => (
          <Column key={c.value} status={c.value} label={c.label} blocks={blocks} tasks={(c.value !== 'done' && blocks?.order(groups[c.value])) || groups[c.value]} projectName={projectName} personOf={personOf} canEdit={canEdit}
            onOpen={onOpen} onToggleDone={onToggleDone} onAdd={onAdd} canDelete={canDelete} onDelete={onDelete} onContextMenu={onContextMenu} />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {dragging && <TaskCard task={dragging} place={blocks?.placeOf(dragging)} projectName={projectLabel(dragging, projectName)} people={personOf?.(dragging) ?? []} onOpen={() => {}} onToggleDone={() => {}} overlay />}
      </DragOverlay>
    </DndContext>
  );
};
