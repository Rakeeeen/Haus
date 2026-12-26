import React, { useState } from 'react';
import type { ScanFigures } from '@/domain/health/inbody';
import type { InBody } from '@/domain/health/watch';
import { Button } from '@/ui/Button';
import { DatePicker } from '@/ui/DatePicker';
import { Field, NumberInput } from '@/ui/Form';
import { ModalActions } from '@/ui/ModalActions';
import { tr } from '@/lib/i18n';

const FIELDS = [
  { key: 'kg', name: () => tr('Weight, kg') }, { key: 'fatPercent', name: () => tr('Body fat %') }, { key: 'muscleKg', name: () => tr('Muscle, kg') },
  { key: 'visceral', name: () => tr('Visceral fat level') }, { key: 'bmi', name: () => 'BMI' },
] as const;
type Key = (typeof FIELDS)[number]['key'];

/**
 * What was read, for him to check and complete: nothing is saved that he hasn't seen. The date is the test's, never
 * today's by default: where the sheet's can't be read the field stays empty until he picks it.
 */
export const InBodyForm: React.FC<{ read: ScanFigures; onSave: (scan: InBody) => void }> = ({ read, onSave }) => {
  const [date, setDate] = useState<string | null>(read.date ?? null);
  const [values, setValues] = useState<Record<Key, string>>(() => Object.fromEntries(FIELDS.map(({ key }) => [key, String(read[key] ?? '')])) as Record<Key, string>);
  const ready = Number(values.kg) > 0 && date !== null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || date === null) return;
    const figures = Object.fromEntries(FIELDS.filter(({ key }) => Number(values[key]) > 0).map(({ key }) => [key, Number(values[key])]));
    onSave({ date, ...figures } as InBody);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p className="text-[14px] text-ink-mute">{tr('Check each figure against the sheet before saving.')}</p>
      <Field label={tr('Date of the test')}><DatePicker flow allowClear={false} ariaLabel={tr('Date of the test')} value={date} onChange={setDate} /></Field>
      {!date && <p className="text-[14px] text-sepia-mark font-bold -mt-2">{tr('Pick the day of the test as the sheet says it.')}</p>}
      <div className="grid grid-cols-2 gap-4">
        {FIELDS.map(({ key, name }) => (
          <Field key={key} label={name()}><NumberInput value={values[key]} onChange={(e) => setValues((all) => ({ ...all, [key]: e.target.value }))} /></Field>
        ))}
      </div>
      <ModalActions><Button type="submit" disabled={!ready}>{tr('Save result')}</Button></ModalActions>
    </form>
  );
};
