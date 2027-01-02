import React, { Suspense } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SharedPageView } from '@/app/pages';
import { signOutUser, type AuthUser } from '@/data/auth';
import { NoAccess } from '@/features/auth/NoAccess';

/**
 * The pages shared with someone's e-mail: all that a person who is not of Haus gets, and what a guest's page links open
 * (`/s/<code>`, or the older `/shared/<page>`). A link to a page that isn't theirs offers to ask for it. `insider` (a guest
 * of Haus) has somewhere to go back to; `accessError` says whether they are of Haus couldn't be checked.
 */
export const SharedArea: React.FC<{ user: AuthUser; firstName: string; insider?: boolean; accessError?: boolean }> = ({
  user, firstName, insider = false, accessError = false,
}) => {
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
        nothing={({ failed, others }) => (
          <NoAccess user={user} error={accessError || failed} onHome={insider || others ? () => navigate('/') : undefined} />
        )}
      />
    </Suspense>
  );
};
