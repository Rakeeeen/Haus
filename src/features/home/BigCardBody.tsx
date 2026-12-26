import type { ComponentProps } from 'react';
import type { CardId } from '@/features/home/useCardSelection';
import { FinanceCardBody } from '@/features/home/components/FinanceCard';
import { HealthCardBody } from '@/features/home/components/HealthCard';
import { FocusCardBody } from '@/features/home/components/FocusCard';
import { TasksCardBody } from '@/features/home/components/TasksCard';
import { TimeCardBody } from '@/features/home/components/TimeCard';
import { WaterCardBody } from '@/features/home/components/WaterCard';

/** What the big card shows for the chosen small card. */
export const BigCardBody: React.FC<{
  card: CardId;
  water: ComponentProps<typeof WaterCardBody>;
  focus: ComponentProps<typeof FocusCardBody>;
  tasks: ComponentProps<typeof TasksCardBody>;
  totalPhysical: number;
  health: ComponentProps<typeof HealthCardBody>;
  time: ComponentProps<typeof TimeCardBody>;
}> = ({ card, water, focus, tasks, totalPhysical, health, time }) => {
  if (card === 'water') return <WaterCardBody {...water} />;
  if (card === 'pomodoro') return <FocusCardBody {...focus} />;
  if (card === 'tasks') return <TasksCardBody {...tasks} />;
  if (card === 'finance') return <FinanceCardBody totalPhysical={totalPhysical} />;
  if (card === 'health') return <HealthCardBody {...health} />;
  return <TimeCardBody {...time} />;
};
