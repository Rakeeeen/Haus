import React, { useState } from 'react';
import { restoreEntry, useTrash } from '@/data/trash';
import { TRASH_DAYS, type TrashEntry, type TrashKind } from '@/domain/trash';
import { Button } from '@/ui/Button';
import { SettingGroup, SettingRow } from '@/ui/SettingRow';
import { locale } from '@/lib/lang';
import { tr } from '@/lib/i18n';

const KIND: Record<TrashKind, string> = {
  task: tr('Task'), project: tr('Project'), sprint: tr('Sprint'), note: tr('Note'), page: tr('Page'), comment: tr('Comment'),
  guest: tr('Guest'), request: tr('Request'), crash: tr('Failure report'), text: tr('A page’s old text'), eaten: tr('Eaten'), food: tr('Saved food'), figure: tr('Measurement'),
};

const about = (entry: TrashEntry) => [KIND[entry.kind], new Date(entry.at).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })].join(' — ');

/** What was deleted lately, by him or by Claude, each to be brought back (SPEC 15.12). */
export const TrashSection: React.FC = () => {
  const entries = useTrash();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const restore = (entry: TrashEntry) => {
    setBusy(entry.id);
    setError('');
    restoreEntry(entry)
      .catch((failure) => { console.warn('Not brought back:', failure); setError(tr('That didn’t work. Try again.')); })
      .finally(() => setBusy(''));
  };

  return (
    <SettingGroup>
      {entries.length === 0 && <SettingRow label={tr('The trash is empty')} hint={tr('What you delete stays here for {days} days.', { days: TRASH_DAYS })} />}
      {error && <p role="alert" className="px-4 py-2 text-[14px] text-rust">{error}</p>}
      {entries.map((entry) => (
        <SettingRow key={entry.id} label={entry.name || tr('Untitled')} hint={about(entry)}>
          <Button size="sm" tone="outline" disabled={busy === entry.id} onClick={() => restore(entry)}>{tr('Bring back')}</Button>
        </SettingRow>
      ))}
    </SettingGroup>
  );
};
