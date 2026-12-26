import React, { useRef, useState } from 'react';
import type { Known, ScanFigures } from '@/domain/health/inbody';
import type { InBody } from '@/domain/health/watch';
import { InBodyForm } from '@/features/health/components/panels/InBodyForm';
import { readSheet } from '@/features/health/components/panels/readSheet';
import { AppModal } from '@/ui/AppModal';
import { Button } from '@/ui/Button';
import { tr } from '@/lib/i18n';

/** A photo of the sheet in, its figures out, checked and saved. Where nothing can be read, the same form is typed into. */
export const InBodyUpload: React.FC<{ known: Known; onSave: (scan: InBody) => void }> = ({ known, onSave }) => {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [read, setRead] = useState<ScanFigures | null>(null);

  const take = async (photo: File) => {
    setProgress(0);
    try {
      setRead(await readSheet(photo, setProgress, known));
    } catch (error) {
      console.error('InBody reading failed:', error);
      setRead({});
    } finally {
      setProgress(null);
    }
  };

  return (
    <>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { const photo = e.target.files?.[0]; e.target.value = ''; if (photo) void take(photo); }} />
      <Button tone="ink" disabled={progress !== null} onClick={() => input.current?.click()}>
        {progress !== null ? tr('Reading the sheet… {n}%', { n: Math.round(progress * 100) }) : tr('Upload an InBody photo')}
      </Button>
      <AppModal isOpen={read !== null} onClose={() => setRead(null)} title={tr('Your InBody result')} maxWidth="max-w-md">
        {read && <InBodyForm read={read} onSave={(scan) => { onSave(scan); setRead(null); }} />}
      </AppModal>
    </>
  );
};
