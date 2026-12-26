import React, { useEffect, useState } from 'react';
import { AppModal } from '@/ui/AppModal';
import { Button } from '@/ui/Button';
import { Field, NumberInput } from '@/ui/Form';
import { ModalActions } from '@/ui/ModalActions';
import { tr } from '@/lib/i18n';

/** A goal of his, changed by pressing the number where it is shown. */
export const GoalModal: React.FC<{
  isOpen: boolean; title: string; label: string; current: number | undefined; onClose: () => void; onSave: (value: number) => void;
}> = ({ isOpen, title, label, current, onClose, onSave }) => {
  const [value, setValue] = useState('');
  useEffect(() => { if (isOpen) setValue(String(current ?? '')); }, [isOpen, current]);
  const next = Number(value);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!(next > 0)) return;
    onSave(next);
    onClose();
  };
  return (
    <AppModal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-sm">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label={label}>
          <NumberInput autoFocus value={value} onFocus={(e) => e.target.select()} onChange={(e) => setValue(e.target.value)} />
        </Field>
        <ModalActions><Button type="submit" disabled={!(next > 0)}>{tr('Save Changes')}</Button></ModalActions>
      </form>
    </AppModal>
  );
};
