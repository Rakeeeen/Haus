import React, { useEffect, useMemo, useState } from 'react';
import { useWhoseTasks } from '@/data/useWhoseTasks';
import { forMeOf, validWhose, whoseOptions } from '@/domain/work/whose';
import { OWNER_KEY } from '@/domain/work/sharing';
import { isDay, isText, oneOf } from '@/lib/useStoredState';
import { usePreference } from '@/data/usePreference';
import { NAME } from '@/constants/brand';
import { useWork } from '@/data/useWork';
import { addDays, dayKey, filterTasks, type DayFilter, OPEN_STATUSES } from '@/domain/work/tasks';
import type { Task, TaskStatus } from '@/domain/work/types';
import { matchesSprint, sortSprints, sprintTitle, type SprintChoice } from '@/domain/work/sprints';
import { Button } from '@/ui/Button';
import { DatePicker } from '@/ui/DatePicker';
import { FilterSelect } from '@/ui/FilterSelect';
import { SearchField } from '@/ui/SearchField';
import { IconPlus as Plus } from '@/ui/icons';
import { Tabs } from '@/ui/Tabs';
import { TaskBoard } from '@/features/work/components/TaskBoard';
import { TaskCalendar } from '@/features/work/components/TaskCalendar';
import { useTaskEditor } from '@/features/work/components/useTaskEditor';
import { useTaskMenu } from '@/shared/work/useTaskMenu';
import { TaskTable } from '@/features/work/components/TaskTable';
import { useProjectUse } from '@/features/work/useProjectUse';
import { byRecentUse } from '@/domain/work/recentProjects';
import { WorkLoading } from '@/features/work/components/WorkLoading';
import { WorkShell } from '@/features/work/components/WorkShell';
import { useDayBlocks } from '@/shared/work/useDayBlocks';
import { singleDayOf } from '@/domain/work/blocks';
import { tr } from '@/lib/i18n';

type View = 'board' | 'table' | 'calendar';
type DayChoice = 'today' | 'tomorrow' | 'overdue' | 'all' | 'undated' | 'pick';
type StatusChoice = 'all' | 'open' | TaskStatus;

const VIEWS = [{ value: 'board', label: tr('Board') }, { value: 'table', label: tr('Table') }, { value: 'calendar', label: tr('Calendar') }] as const;
const DAYS = [
  { value: 'today', label: tr('Today') }, { value: 'tomorrow', label: tr('Tomorrow') }, { value: 'overdue', label: tr('Overdue') }, { value: 'all', label: tr('All') },
  { value: 'undated', label: tr('No date') }, { value: 'pick', label: tr('Pick a date') },
] as const;
const STATUSES = [
  { value: 'all', label: tr('All') }, { value: 'open', label: tr('Open') }, { value: 'todo', label: tr('To do') },
  { value: 'doing', label: tr('Doing') }, { value: 'hold', label: tr('On hold') }, { value: 'done', label: tr('Done') }, { value: 'dropped', label: tr('Dropped') },
] as const;

const isView = oneOf<View>(['board', 'table', 'calendar']);

export const Tasks: React.FC<{ navigate: (to: string) => void; author: string; authorPhoto?: string | null }> = ({ navigate, author, authorPhoto = null }) => {
  const { tasks, sprints, projects, ready, canEditTask, canDeleteTask, deleteTaskWithUndo, setTaskStatus, toggleTaskDone, me } = useWork();
  const [storedWhose, setWhose] = useWhoseTasks('all');
  const [view, setView] = usePreference<View>('work_tasks_view', 'board', isView);
  const [dayChoice, setDayChoice] = usePreference<DayChoice>('work_tasks_day', 'all', oneOf(DAYS.map((d) => d.value)));
  const [picked, setPicked] = usePreference('work_tasks_picked_day', dayKey(new Date()), isDay);
  const [statusChoice, setStatusChoice] = usePreference<StatusChoice>('work_tasks_status', 'all', oneOf(STATUSES.map((s) => s.value)));
  const [projectChoice, setProjectChoice] = usePreference<string>('work_tasks_project', 'all', isText);
  // The project list opens with the one chosen last, so the usual one is a click away.
  const { use: projectUse, markUsed } = useProjectUse();
  const chooseProject = (id: string) => { setProjectChoice(id); if (id !== 'all' && id !== 'none') markUsed(id); };
  const [sprintChoice, setSprintChoice] = usePreference<SprintChoice>('work_tasks_sprint', 'all', isText);
  const [query, setQuery] = useState('');
  const editor = useTaskEditor(author, authorPhoto);
  const whoseChoices = useMemo(() => whoseOptions(editor.people, me), [editor.people, me]);
  const whose = validWhose(storedWhose, whoseChoices);

  useEffect(() => { document.title = `${NAME} — ${tr('All tasks')}`; }, []);

  const projectName = useMemo(() => {
    const names = new Map(projects.map((p) => [p.id, p.name]));
    return (id: string | null) => (id ? names.get(id) ?? null : null);
  }, [projects]);

  // "Today" and "Tomorrow" are worked out each time the page draws, so they follow the real date on their own.
  const day: DayFilter = dayChoice === 'pick' ? { kind: 'day', day: picked }
    : dayChoice === 'tomorrow' ? { kind: 'day', day: addDays(dayKey(new Date()), 1) } : { kind: dayChoice };
  const statuses: TaskStatus[] | undefined = statusChoice === 'all' ? undefined : statusChoice === 'open' ? [...OPEN_STATUSES] : [statusChoice];
  const base = { statuses, projectId: projectChoice === 'all' ? undefined : projectChoice, query, forMe: forMeOf(whose, me) };
  // A sprint that has since been removed narrows nothing.
  const sprint: SprintChoice = ['all', 'active', 'none'].includes(sprintChoice) || sprints.some((s) => s.id === sprintChoice) ? sprintChoice : 'all';
  const inSprint = tasks.filter((t) => matchesSprint(t, sprint, sprints));
  const shown = filterTasks(inSprint, { ...base, day });
  const dayBlocks = useDayBlocks(me === OWNER_KEY, view === 'calendar' ? null : singleDayOf(day));
  const calendarTasks = filterTasks(inSprint, { ...base, day: { kind: 'all' } });

  const dayForNew = day.kind === 'day' ? day.day : dayKey(new Date());
  const openNew = (defaults: Partial<Task> = {}) => editor.open({ kind: 'new', defaults: { date: dayForNew, ...defaults } });
  const openTask = (task: Task) => editor.open({ kind: 'edit', task });
  const work = useWork();
  const { onContextMenu, menu } = useTaskMenu(work, openTask);

  return (
    <WorkShell
      navigate={navigate}
      crumbs={[{ label: tr('Home'), to: 'home' }, { label: tr('Tasks'), to: 'work' }, { label: tr('All tasks') }]}
      title={tr('All tasks')}
      actions={<Button onClick={() => openNew()}><Plus size={16} />{tr('New task')}</Button>}
    >
      <Tabs options={VIEWS} value={view} onChange={setView} layoutId="work-tasks-view" ruled />

      <div className="spring-group phone-grid flex flex-wrap items-center gap-3">
        <FilterSelect label={tr('Whose')} options={whoseChoices} value={whose} onChange={setWhose} />
        {view !== 'calendar' && <FilterSelect label={tr('Day')} options={DAYS} value={dayChoice} onChange={setDayChoice} />}
        {view !== 'calendar' && dayChoice === 'pick' && <DatePicker ariaLabel={tr('Day')} allowClear={false} value={picked} onChange={(d) => d && setPicked(d)} />}
        <FilterSelect label={tr('Status')} options={STATUSES} value={statusChoice} onChange={setStatusChoice} />
        <FilterSelect
          label={tr('Project')}
          options={[{ value: 'all', label: tr('All') }, { value: 'none', label: tr('No project') }, ...byRecentUse(projects, projectUse).map((p) => ({ value: p.id, label: p.name }))]}
          value={projectChoice}
          onChange={chooseProject}
        />
        {sprints.length > 0 && (
          <FilterSelect
            label={tr('Sprint')}
            options={[
              { value: 'all', label: tr('All') }, { value: 'active', label: tr('Running now') }, { value: 'none', label: tr('No sprint') },
              ...sortSprints(sprints).filter((s) => s.status !== 'done' || s.id === sprint).map((s) => ({ value: s.id, label: `${projectName(s.projectId) ?? ''} · ${sprintTitle(s)}` })),
            ]}
            value={sprint}
            onChange={setSprintChoice}
          />
        )}
        <SearchField value={query} onChange={setQuery} label={tr('Search tasks')} />
      </div>
      <hr className="border-0 border-t border-ink/10 w-full my-2" />

      {!ready ? (
        <WorkLoading />
      ) : view === 'board' ? (
        <TaskBoard
          tasks={shown}
          blocks={dayBlocks}
          projectName={projectName}
          personOf={editor.personOf}
          showDropped={shown.some((t) => t.status === 'dropped')}
          onOpen={openTask}
          canEdit={canEditTask}
          onMove={setTaskStatus}
          onToggleDone={toggleTaskDone}
          canDelete={canDeleteTask}
          onDelete={deleteTaskWithUndo}
          onContextMenu={onContextMenu}
          onAdd={(status) => openNew({ status })}
        />
      ) : view === 'table' ? (
        <TaskTable tasks={shown} blocks={dayBlocks} projectName={projectName} personOf={editor.personOf} canEdit={canEditTask} onOpen={openTask} onToggleDone={toggleTaskDone} onSetStatus={setTaskStatus} canDelete={canDeleteTask} onDelete={deleteTaskWithUndo} onContextMenu={onContextMenu} />
      ) : (
        <TaskCalendar tasks={calendarTasks} onOpen={openTask} onContextMenu={onContextMenu} onAddOnDay={(d) => openNew({ date: d })} />
      )}

      {editor.modal}
      {menu}
    </WorkShell>
  );
};
