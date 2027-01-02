import React from 'react';
import { PageColumn } from '@/ui/PageColumn';
import { PageFrame } from '@/ui/PageFrame';
import { PageHeader, type Crumb } from '@/ui/PageHeader';

/** The frame of a guest's page: the way back, their name, then the content. */
export const GuestShell: React.FC<{
  crumbs: readonly Crumb[]; title: string; navigate: (to: string) => void; children: React.ReactNode;
}> = ({ crumbs, title, navigate, children }) => (
  <PageFrame>
    <PageHeader crumbs={crumbs} title={title} navigate={navigate} className="max-w-page mb-6" />
    <PageColumn>{children}</PageColumn>
  </PageFrame>
);
