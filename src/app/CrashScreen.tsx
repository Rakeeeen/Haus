import React, { useState } from 'react';
import { Button } from '@/ui/Button';
import { CopyButton } from '@/ui/CopyButton';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { OOPS_ICON } from '@/ui/sketchIcons.data';
import { Wordmark } from '@/ui/Wordmark';
import { tr } from '@/lib/i18n';

const home = () => { window.location.hash = '#/'; window.location.reload(); };

/** What shows when a screen falls over: what happened in plain words, the two ways back, and the details if asked for. */
export const CrashScreen: React.FC<{ reloading: boolean; details: string }> = ({ reloading, details }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col items-center justify-center gap-10 px-6 py-12 text-center font-sans-main">
      <Wordmark className="text-sepia font-black text-2xl" />
      <div className="w-full max-w-md flex flex-col items-center gap-6 rounded-[28px] border border-ink/10 bg-paper-dark p-8 sm:p-10">
        <SketchSvg size={128}><Boil frames={OOPS_ICON.frames} /></SketchSvg>
        <div className="flex flex-col gap-2">
          <h1 className="text-[28px] font-black leading-tight">{tr('Something came unplugged')}</h1>
          <p className="text-[16px] text-ink-mute">{reloading ? tr('Reloading the page now. Your data is safe.') : tr('This screen stopped working. Your data is safe.')}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={() => window.location.reload()}>{tr('Reload now')}</Button>
          <Button tone="outline" onClick={home}>{tr('Go home')}</Button>
        </div>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} // audit-disable-line raw-element — a quiet line of text
          className="text-[14px] text-ink-faint hover:text-ink transition-colors cursor-pointer">{tr('What happened')}</button>
        {open && (
          <div className="w-full flex flex-col gap-3">
            <pre dir="ltr" className="w-full max-h-32 overflow-auto rounded-2xl bg-ink/5 p-4 text-start text-[12px] whitespace-pre-wrap break-words select-text">{details}</pre>
            <CopyButton small text={details} label={tr('Copy')} copiedLabel={tr('Copied')} />
          </div>
        )}
      </div>
    </div>
  );
};
