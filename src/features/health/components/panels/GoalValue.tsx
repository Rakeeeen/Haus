import React, { useState } from 'react';
import { GoalModal } from '@/features/health/components/panels/GoalModal';
import { ValueButton } from '@/ui/ValueButton';
import { tr } from '@/lib/i18n';

/**
 * A goal as it is written inside a sentence: pressed, it asks for the new one. `scale` is what one of the typed unit is in
 * the stored one (sleep is typed in hours and kept in minutes).
 */
export const GoalValue: React.FC<{
  value: number | undefined; title: string; label: string; scale?: number; onSave: (value: number) => void; children: React.ReactNode;
}> = ({ value, title, label, scale = 1, onSave, children }) => {
  const [editing, setEditing] = useState(false);
  return (
    <>
      <ValueButton onClick={() => setEditing(true)} data-tip={tr('Change it')}>{children}</ValueButton>
      <GoalModal isOpen={editing} title={title} label={label} current={value === undefined ? undefined : value / scale} onClose={() => setEditing(false)} onSave={(next) => onSave(next * scale)} />
    </>
  );
};
