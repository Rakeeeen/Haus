import React, { useEffect, useState } from 'react';
import { AppModal } from '@/ui/AppModal';
import { Button } from '@/ui/Button';
import { formatEGP } from '@/domain/finance/money';
import {
  BUCKET_ICONS, bucketName, bucketNameError, canRemoveBucket, iconForName, type BucketIcon, type BucketInfo,
} from '@/domain/finance/buckets';
import { BUCKET_VECTORS } from '@/features/finance/components/visuals';
import { Field, ModalForm, TextInput } from '@/features/finance/components/forms';
import { tr } from '@/lib/i18n';
import { Pressable } from '@/ui/Pressable';

/** The drawings to choose from; the one picked has an ink ring. */
const IconPicker: React.FC<{ value: BucketIcon; onChange: (icon: BucketIcon) => void }> = ({ value, onChange }) => (
  <div role="radiogroup" aria-label={tr('Icon')} className="grid grid-cols-5 gap-2">
    {BUCKET_ICONS.map((icon) => {
      const Vector = BUCKET_VECTORS[icon];
      const chosen = icon === value;
      return (
        <Pressable
          key={icon}
          type="button"
          role="radio"
          aria-checked={chosen}
          aria-label={icon}
          onClick={() => onChange(icon)}
          className={`push cursor-pointer aspect-square rounded-2xl grid place-items-center border transition-colors ${chosen ? 'border-ink bg-ink/5' : 'border-transparent hover:bg-ink/5'}`}
        >
          <Vector balance={0} />
        </Pressable>
      );
    })}
  </div>
);

/** Removing asks once more, and says where the money goes: nowhere, it is in the bank all along. */
const RemoveBucket: React.FC<{ balance: number; onRemove: () => void }> = ({ balance, onRemove }) => {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <Pressable type="button" onClick={() => setAsking(true)} className="self-start cursor-pointer font-sans-main text-[14px] text-rust hover:underline underline-offset-4">
        {tr('Remove this bucket')}
      </Pressable>
    );
  }
  return (
    <div className="rounded-2xl border border-rust/40 px-4 py-4 flex flex-col gap-3">
      <p className="font-sans-main text-[14px] text-ink">
        {balance > 0 ? tr('Its {amount} stay in the bank, in no bucket.', { amount: formatEGP(balance) }) : tr('It holds nothing.')}
      </p>
      <div className="flex gap-2">
        <Button tone="danger" size="sm" onClick={onRemove}>{tr('Remove it')}</Button>
        <Button tone="outline" size="sm" onClick={() => setAsking(false)}>{tr('Keep it')}</Button>
      </div>
    </div>
  );
};

/**
 * A bucket made, renamed or removed. A new one gets its drawing from its name as it is typed (`iconForName`) until another is
 * picked; the id is made here, once, and never changes.
 */
export const BucketModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  /** null makes a new one. */
  bucket: BucketInfo | null;
  list: BucketInfo[];
  /** What the bucket holds now (0 for a new one). */
  balance: number;
  onSave: (bucket: BucketInfo) => Promise<void> | void;
  onRemove: (id: string) => Promise<void> | void;
}> = ({ isOpen, onClose, bucket, list, balance, onSave, onRemove }) => {
  const [name, setName] = useState('');
  const [picked, setPicked] = useState<BucketIcon | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setName(bucket ? bucketName(bucket) : '');
    setPicked(bucket?.icon ?? null);
  }, [isOpen, bucket]);

  const others = list.filter((b) => b.id !== bucket?.id);
  const icon = picked ?? iconForName(name, others.map((b) => b.icon));
  const error = bucketNameError(name, list, bucket?.id);

  const run = async (work: () => Promise<void> | void) => {
    if (saving) return;
    setSaving(true);
    try {
      await work();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (error) return;
    // A first bucket left with its own name keeps the English one, so it still reads in both languages.
    const kept = bucket && name.trim() === bucketName(bucket) ? bucket.name : name.trim();
    run(() => onSave({ id: bucket?.id ?? `b_${crypto.randomUUID().slice(0, 8)}`, name: kept, icon }));
  };

  return (
    <AppModal isOpen={isOpen} onClose={onClose} title={bucket ? tr('Edit bucket') : tr('New bucket')} raw maxWidth="max-w-sm">
      <ModalForm onSubmit={submit} disabled={!!error || saving} submitLabel={error ?? (bucket ? tr('Save') : tr('Add bucket'))}>
        <Field label={tr('Name')}>
          <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder={tr('e.g. Travel')} maxLength={24} required autoFocus />
        </Field>
        <Field label={tr('Icon')} hint={picked ? undefined : tr('Picked from the name. Choose another if you like.')}>
          <IconPicker value={icon} onChange={setPicked} />
        </Field>
        {bucket && (canRemoveBucket(bucket.id)
          ? <RemoveBucket balance={balance} onRemove={() => run(() => onRemove(bucket.id))} />
          : <p className="font-sans-main text-[14px] text-ink-mute">{tr('Future stays: the gold and Thndr count into it.')}</p>)}
      </ModalForm>
    </AppModal>
  );
};
