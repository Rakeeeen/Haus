import { useEffect, useState } from 'react';
import { deleteToTrash } from '@/data/trash';
import { tr } from '@/lib/i18n';
import { collection } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { watchQuery } from '@/data/sharedDoc';

/** One kind of failure, as the Worker keeps it (worker/src/crash.js). */
export interface CrashReport {
  id: string;
  message: string;
  page: string;
  device: string;
  count: number;
  last: string;
}

const COL = 'crash_reports';

/** What has broken in Haus, the latest first; Hamed's to read and clear. */
export function useCrashReports(): { reports: CrashReport[]; clear: (id: string) => void } {
  const [reports, setReports] = useState<CrashReport[]>([]);
  useEffect(() => watchQuery(
    COL, collection(db, COL),
    (snap) => setReports(snap.docs.map((d) => ({ ...(d.data() as Omit<CrashReport, 'id'>), id: d.id })).sort((a, b) => String(b.last).localeCompare(String(a.last)))),
    (error) => console.warn('Crash reports listen error:', error),
  ), []);
  const clear = (id: string) => {
    const name = reports.find((report) => report.id === id)?.message.slice(0, 60) ?? '';
    void deleteToTrash({ kind: 'crash', name, label: tr('Removed {name}', { name: tr('a failure report') }), paths: [`${COL}/${id}`] })
      .catch((error) => console.warn('Not cleared:', error));
  };
  return { reports, clear };
}
