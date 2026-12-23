import React, { useEffect } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useWork } from '@/data/useWork';
import { findShared } from '@/domain/work/pageShare';

/** A shared page's link, opened by Hamed: the page itself. */
export const SharedToOwn: React.FC = () => <Navigate to={`/work/pages/${useParams().id}`} replace />;

/** The short link (`/s/code`), opened by Hamed: the page it stands for, once the pages are here. */
export const ShortToOwn: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  const { pages, ready, notesReady, loadNotes } = useWork();
  useEffect(() => { loadNotes(); }, [loadNotes]);
  const page = findShared(pages, { code });
  if (page) return <Navigate to={`/work/pages/${page.id}`} replace />;
  return ready && notesReady ? <Navigate to="/work/pages" replace /> : null;
};
