import { PageFrame } from '@/ui/PageFrame';
import React from 'react';
import { PageHeader, type Crumb } from '@/ui/PageHeader';
import { PageColumn } from '@/ui/PageColumn';

/** The frame every work page shares: the way back, the title, what the page offers up top, then its content. */
export const WorkShell: React.FC<{
  crumbs: readonly Crumb[];
  title: string;
  navigate: (to: string) => void;
  actions?: React.ReactNode;
  children: React.ReactNode;
}> = ({ crumbs, title, navigate, actions, children }) => (
  <PageFrame>
    <PageHeader
      crumbs={crumbs}
      title={title}
      navigate={navigate}
      aside={actions && <div className="spring-group flex items-center gap-3">{actions}</div>}
      className="max-w-page mb-6"
    />
    <PageColumn>{children}</PageColumn>
  </PageFrame>
);
