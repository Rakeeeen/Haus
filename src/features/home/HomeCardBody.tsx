import React from 'react';
import type { LastPage } from '@/data/useLastPage';
import type { Viewer } from '@/domain/access';
import { lookerKey, peopleOf } from '@/domain/work/people';
import type { Task } from '@/domain/work/types';
import { FinanceCardBody } from '@/features/home/components/FinanceCard';
import { FocusCardBody } from '@/features/home/components/FocusCard';
import { HealthCardBody } from '@/features/home/components/HealthCard';
import { PagesCardBody } from '@/features/home/components/PagesCard';
import { TasksCardBody } from '@/features/home/components/TasksCard';
import { TimeCardBody } from '@/features/home/components/TimeCard';
import { WaterCardBody } from '@/features/home/components/WaterCard';
import type { CardId } from '@/features/home/useCardSelection';
import { useExtraClocks } from '@/features/home/useExtraClocks';
import type { HomeData } from '@/features/home/useHomeData';

/** The Tasks card: today's list, with whose each one is. */
const HomeTasksCard: React.FC<{ data: HomeData; viewer: Viewer }> = ({ data: { isOwner, tasks }, viewer }) => {
  const { work, dueToday, blockOf, oldTask, cheer, onTaskMenu, projectName } = tasks;
  const peopleOfTask = (task: Task) => peopleOf(task, work?.projects ?? [], { key: lookerKey(isOwner, work?.guestUid ?? null), name: viewer.firstName, photoUrl: viewer.photoUrl });
  return <TasksCardBody today={dueToday} blockOf={blockOf} oldTask={oldTask} ready={!!work?.ready} cheer={cheer} projectName={projectName}
    peopleOf={peopleOfTask} onFinish={(task) => work?.setTaskStatus(task, 'done')} onContextMenu={onTaskMenu} />;
};

/** What the open card shows. */
export const HomeCardBody: React.FC<{ card: CardId; data: HomeData; viewer: Viewer; lastPage: LastPage | null; onOpenPage: (id: string) => void }> = ({ card, data, viewer, lastPage, onOpenPage }) => {
  const extraClocks = useExtraClocks(viewer.email);
  const { water, focusCard, totalPhysical, health, clock } = data;
  if (card === 'water') return <WaterCardBody glasses={water.glasses} goal={water.goal} fillLevel={water.fillLevel} closedText={water.closedText} full={water.full} onAddGlass={water.addCup} />;
  if (card === 'pomodoro') return <FocusCardBody {...focusCard} />;
  if (card === 'tasks') return <HomeTasksCard data={data} viewer={viewer} />;
  if (card === 'finance') return <FinanceCardBody totalPhysical={totalPhysical} />;
  if (card === 'health') return <HealthCardBody {...health} />;
  if (card === 'pages') return <PagesCardBody last={lastPage} onOpen={onOpenPage} />;
  return <TimeCardBody clock={clock} extraClocks={extraClocks} />;
};
