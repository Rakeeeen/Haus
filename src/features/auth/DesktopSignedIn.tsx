import React from 'react';
import { tr } from '@/lib/i18n';
import { AuthScreen } from '@/features/auth/components/AuthScreen';
import { Button } from '@/ui/Button';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { HOME_ICON } from '@/ui/sketchIcons.data';
import { CornerChoices } from '@/features/auth/components/CornerChoices';

/** Where the browser is left after signing the Mac app in: Haus's own screen, and a button that brings the app up. */
export const DesktopSignedIn: React.FC<{ openUrl: string; failed: boolean }> = ({ openUrl, failed }) => (
  <AuthScreen title={failed ? tr('Sign-in didn’t finish') : tr('All good')} gap="mb-4"
    corner={<CornerChoices />}
    mark={<SketchSvg size={72}><Boil frames={HOME_ICON.frames} />{Object.entries(HOME_ICON.parts).map(([name, frames]) => <Boil key={name} frames={frames} />)}</SketchSvg>}>
    <p className={`text-[16px] text-ink-mute leading-relaxed ${failed ? '' : 'mb-8'}`}>{failed ? tr('Go back to Haus and try again.') : tr('You’re signed in. Open Haus and carry on.')}</p>
    {/* The app answers with nothing to show, so this page stays where it is. */}
    {!failed && <Button onClick={() => { window.location.href = openUrl; }} className="w-full">{tr('Open Haus')}</Button>}
  </AuthScreen>
);
