import React from 'react';
import { useCrashReports, type CrashReport } from '@/data/useCrashReports';
import { Button } from '@/ui/Button';
import { SettingGroup, SettingRow } from '@/ui/SettingRow';
import { locale } from '@/lib/lang';
import { tr } from '@/lib/i18n';

const about = (report: CrashReport) => [
  report.device, report.page,
  new Date(report.last).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }),
  report.count > 1 ? tr('{n} times', { n: report.count }) : '',
].filter(Boolean).join(' · ');

/** What broke lately, to be looked at and cleared (SPEC 15.10). Nothing is shown while nothing has. */
export const CrashRows: React.FC = () => {
  const { reports, clear } = useCrashReports();
  if (!reports.length) return null;
  return (
    <SettingGroup title={tr('What broke')}>
      {reports.slice(0, 20).map((report) => (
        <SettingRow key={report.id} label={about(report)} hint={<bdi dir="ltr" className="block break-words">{report.message}</bdi>}>
          <Button size="sm" tone="ghost" onClick={() => clear(report.id)}>{tr('Delete')}</Button>
        </SettingRow>
      ))}
    </SettingGroup>
  );
};
