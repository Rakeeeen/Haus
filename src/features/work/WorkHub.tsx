import React, { useEffect, useMemo } from 'react';
import { useWhoseTasks } from '@/data/useWhoseTasks';
import { forMeOf, validWhose, whoseOptions } from '@/domain/work/whose';
import { Avatar } from '@/ui/Avatar';
import { isDay, manyOf, oneOf } from '@/lib/useStoredState';
import { usePreference } from '@/data/usePreference';
import { useHubTaskStatuses } from '@/data/useHubTaskStatuses';
import { NAME } from '@/constants/brand';
import { useWork } from '@/data/useWork';
import { useProjectUse } from '@/features/work/useProjectUse';
import { SwipeRow } from '@/ui/SwipeRow';
import { useTaskMenu } from '@/shared/work/useTaskMenu';
import { byMostOpened } from '@/domain/work/recentProjects';
import { projectLabel, countTasks, filterProjectsByStatus, progressOf, PROJECT_STATUSES, tasksByProject } from '@/domain/work/projects';
import { addDays, dayKey, filterTasks, isOpen, sortTasks, type DayFilter } from '@/domain/work/tasks';
import type { ProjectStatus } from '@/domain/work/types';
import { AutoHeight } from '@/ui/AutoHeight';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { IconPlus as Plus } from '@/ui/icons';
import { DatePicker } from '@/ui/DatePicker';
import { FilterMulti, FilterSelect } from '@/ui/FilterSelect';
import { ProgressBar } from '@/ui/ProgressBar';
import { DoneTick } from '@/features/work/components/DoneTick';
import { shortDate } from '@/features/work/components/chips';
import { StatusPicker } from '@/features/work/components/StatusPicker';
import { useTaskEditor } from '@/features/work/components/useTaskEditor';
import { WorkLoading } from '@/features/work/components/WorkLoading';
import { WorkShell } from '@/features/work/components/WorkShell';
import { CalendarNotice } from '@/features/work/components/CalendarNotice';
import { BlockMark } from '@/shared/work/BlockMark';
import { useDayBlocks } from '@/shared/work/useDayBlocks';
import { singleDayOf } from '@/domain/work/blocks';
import { tr } from '@/lib/i18n';

type DayChoice = 'all' | 'today' | 'tomorrow' | 'overdue' | 'pick';
const DAYS = [
  { value: 'all', label: tr('All') }, { value: 'today', label: tr('Today') }, { value: 'tomorrow', label: tr('Tomorrow') },
  { value: 'overdue', label: tr('Overdue') }, { value: 'pick', label: tr('Pick a date') },
] as const;
const TASK_STATUS_OPTIONS = [{ value: 'todo', label: tr('To do') }, { value: 'doing', label: tr('Doing') }, { value: 'hold', label: tr('On hold') }, { value: 'done', label: tr('Done') }, { value: 'dropped', label: tr('Dropped') }] as const;

/** The way into the work side: Projects, Tasks, Notes; the projects and the tasks, each narrowed the way you choose. */
export const WorkHub: React.FC<{ navigate: (to: string) => void; author: string; authorPhoto?: string | null }> = ({ navigate, author, authorPhoto = null }) => {
  const { role, me, projects, tasks, privates, ready, canEditTask, canDeleteTask, deleteTaskWithUndo, toggleTaskDone, setTaskStatus } = useWork();
  const [storedWhose, setWhose] = useWhoseTasks();
  const editor = useTaskEditor(author, authorPhoto);
  const work = useWork();
  const { onContextMenu, menu } = useTaskMenu(work, (task) => editor.open({ kind: 'edit', task }));
  const whoseChoices = useMemo(() => whoseOptions(editor.people, me), [editor.people, me]);
  const whose = validWhose(storedWhose, whoseChoices);
  // What is chosen here is remembered (even after a refresh); "Today" is remembered as "Today", not as one date.
  const [projectStatuses, setProjectStatuses] = usePreference<ProjectStatus[]>('work_hub_project_statuses', [], manyOf(PROJECT_STATUSES.map((s) => s.value)));
  const [dayChoice, setDayChoice] = usePreference<DayChoice>('work_hub_day', 'all', oneOf(DAYS.map((d) => d.value)));
  const [picked, setPicked] = usePreference('work_hub_picked_day', dayKey(new Date()), isDay);
  const [taskStatuses, setTaskStatuses] = useHubTaskStatuses();

  useEffect(() => { document.title = `${NAME} — ${tr('Tasks')}`; }, []);

  const byProject = useMemo(() => tasksByProject(tasks), [tasks]);
  // The projects opened most come first — the ones in use are on top.
  const { use: projectUse } = useProjectUse();
  const shownProjects = byMostOpened(filterProjectsByStatus(projects, projectStatuses), projectUse);
  // "Today" and "Tomorrow" are worked out as the page draws, so they follow the real date.
  const day: DayFilter = dayChoice === 'pick' ? { kind: 'day', day: picked }
    : dayChoice === 'tomorrow' ? { kind: 'day', day: addDays(dayKey(new Date()), 1) } : { kind: dayChoice };
  const forMe = forMeOf(whose, me);
  // One day's list goes in the order of that day's calendar blocks (the owner only).
  const dayBlocks = useDayBlocks(role === 'owner', singleDayOf(day));
  const sorted = sortTasks(filterTasks(tasks, { day, statuses: taskStatuses, forMe }));
  const shownTasks = dayBlocks?.order(sorted) ?? sorted;
  const projectName = (id: string | null) => projects.find((p) => p.id === id)?.name ?? null;
  const open = tasks.filter((t) => isOpen(t) && (!forMe || t.assigneeUids.includes(forMe))).length;

  return (
    <WorkShell navigate={navigate} crumbs={[{ label: tr('Home'), to: 'home' }, { label: tr('Tasks') }]} title={tr('Tasks')}>
      {/* The way into each full page: one quiet row, instead of three big tiles repeating the cards below. */}
      <div className="spring-group phone-grid flex flex-wrap gap-2">
        <Button tone="outline" size="sm" onClick={() => navigate('work/projects')}>{tr('Projects')}<span className="text-ink-mute">{projects.length}</span></Button>
        <Button tone="outline" size="sm" onClick={() => navigate('work/tasks')}>{tr('All tasks')}<span className="text-ink-mute">{open} {tr('open')}</span></Button>
        <Button tone="outline" size="sm" onClick={() => navigate('work/sprints')}>{tr('Sprints')}</Button>
        {role === 'owner' && <Button tone="outline" size="sm" onClick={() => navigate('work/pages')}>{tr('Pages')}</Button>}
        <Button tone="outline" size="sm" onClick={() => navigate('work/notes')}>{tr('Notes')}</Button>
        {role === 'owner' && <Button tone="outline" size="sm" onClick={() => navigate('work/activity')}>{tr('Logs')}</Button>}
      </div>
      <hr className="border-0 border-t border-ink/10 w-full my-2" />
      <CalendarNotice isOwner={role === 'owner'} />

      {!ready ? (
        <WorkLoading />
      ) : (
        <div className="flex flex-col gap-6">
          <section className="card flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-mono-main text-[14px] font-semibold uppercase tracking-[0.22em] text-ink-mute">{tr('Tasks')}</h2>
              <div className="spring-group phone-grid flex flex-wrap items-center gap-2 max-sm:w-full">
                <FilterSelect label={tr('Whose')} options={whoseChoices} value={whose} onChange={setWhose} />
                <FilterSelect label={tr('Day')} options={DAYS} value={dayChoice} onChange={setDayChoice} />
                {dayChoice === 'pick' && <DatePicker ariaLabel={tr('Day')} allowClear={false} value={picked} onChange={(d) => d && setPicked(d)} />}
                <FilterMulti label={tr('Status')} options={TASK_STATUS_OPTIONS} values={taskStatuses} onChange={setTaskStatuses} />
              </div>
            </div>
            <AutoHeight>
            <div className="flex flex-col max-h-[70vh] overflow-y-auto">
              {shownTasks.length === 0 && <p className="font-mono-main text-[14px] text-ink-mute">{tr('No tasks match.')}</p>}
              {shownTasks.map((task) => {
                const place = dayBlocks?.placeOf(task);
                return (
                <SwipeRow key={task.id} radius="rounded-none" enabled={canDeleteTask(task)} onDelete={() => deleteTaskWithUndo(task)}>
                <div className="flex items-center gap-3 py-1.5 pe-3 border-t border-ink/8" onContextMenu={(e) => onContextMenu(e, task)}>
                  {canEditTask(task) ? <DoneTick done={task.status === 'done'} onToggle={() => toggleTaskDone(task)} /> : <span className="w-5 h-5 shrink-0" />}
                  <div className="min-w-0 flex-1 cursor-pointer" onClick={() => editor.open({ kind: 'edit', task })}>
                    <p dir="auto" className={`font-sans-main text-[16px] font-semibold leading-relaxed text-start truncate title-fit ${task.status === 'done' ? 'line-through text-ink-faint' : ''}`}>{task.title || tr('Untitled')}</p>
                    {task.date && <p className="font-mono-main text-[12px] tracking-wider text-ink-mute">{shortDate(task.date)}</p>}
                  </div>
                  <div className={`flex -space-x-1.5 shrink-0 ${editor.personOf(task).length < 2 ? 'max-sm:hidden' : ''}`}>
                    {editor.personOf(task).slice(0, 3).map((p, i) => <Avatar key={i} name={p.name} photoUrl={p.photoUrl} size={22} className="ring-2 ring-[var(--paper-dark)]" />)}
                  </div>
                  {projectLabel(task, projectName) && <Chip tone="neutral" className="max-sm:!hidden max-w-[180px] !normal-case !tracking-normal"><span dir="auto" className="truncate">{projectLabel(task, projectName)}</span></Chip>}
                  {(task.status !== 'todo' || canEditTask(task)) && <StatusPicker status={task.status} editable={canEditTask(task)} onPick={(next) => setTaskStatus(task, next)} />}
                  {dayBlocks && <BlockMark place={place ?? null} open={isOpen(task)} />}
                </div>
                </SwipeRow>
                );
              })}
              <Button tone="ghost" size="sm" onClick={() => editor.open({ kind: 'new', defaults: { date: day.kind === 'day' ? day.day : dayKey(new Date()) } })} className="justify-start !px-2 mt-2">
                <Plus size={14} /> {tr('New task')}
              </Button>
            </div>
            </AutoHeight>
          </section>
          <section className="card flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-mono-main text-[14px] font-semibold uppercase tracking-[0.22em] text-ink-mute">{tr('Projects')}</h2>
              <FilterMulti label={tr('Status')} options={PROJECT_STATUSES} values={projectStatuses} onChange={setProjectStatuses} />
            </div>
            <AutoHeight>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-10 gap-y-5">
              {shownProjects.length === 0 && <p className="font-mono-main text-[14px] text-ink-mute">{tr('No projects with that status.')}</p>}
              {shownProjects.map((project) => {
                const mine = byProject.get(project.id) ?? [];
                const client = privates[project.id]?.client;
                return (
                  <div key={project.id} onClick={() => navigate(`work/projects/${project.id}`)} className="cursor-pointer group">
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <span dir="auto" className="font-sans-main text-[16px] font-bold leading-relaxed truncate max-sm:whitespace-normal max-sm:break-words text-start group-hover:underline">{project.name}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        {client && <Chip tone="ink">{client}</Chip>}
                        <span className="font-mono-main text-[12px] text-ink-mute tabular-nums">{countTasks(mine).open} {tr('open')}</span>
                      </div>
                    </div>
                    <ProgressBar value={progressOf(mine)} showValue />
                  </div>
                );
              })}
            </div>
            </AutoHeight>
          </section>
        </div>
      )}
      {editor.modal}
      {menu}
    </WorkShell>
  );
};
