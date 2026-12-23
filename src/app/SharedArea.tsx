import React, { Suspense } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SharedPageView } from '@/app/pages';
import { signOutUser, type AuthUser } from '@/data/auth';

/**
 * What someone who is not of Haus gets: the pages shared with their e-mail and nothing else (their link is `/s/<code>`, or the older `/shared/<page>`).
 * Signed in with nothing shared, they get `nothing`.
 */
export const SharedArea: React.FC<{ user: AuthUser; firstName: string; nothing: React.ReactNode }> = ({ user, firstName, nothing }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [, kind, value] = /^\/(shared|s)\/([^/]+)/.exec(pathname) ?? [];
  return (
    <Suspense fallback={null}>
      <SharedPageView
        link={kind === 's' ? { code: value } : { id: value }}
        person={{ name: user.displayName || firstName, email: user.email ?? '', photoUrl: user.photoURL }}
        open={(id) => navigate(`/shared/${id}`)}
        onSignOut={() => void signOutUser()}
        nothing={nothing}
      />
    </Suspense>
  );
};
