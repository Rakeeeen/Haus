import { useEffect, useRef, useState } from 'react';

const SAVE_AFTER_MS = 800;

/**
 * Typing saves itself: changes wait here and are written a moment after they stop, merged into one write. Leaving the page (or
 * hiding the tab) writes what is waiting at once. For a note and a page alike: what is on screen leads, and the copy that comes
 * back from the server is not read into the fields again.
 */
export function useSaveWhenIdle<Patch extends object>(id: string | undefined, save: (id: string, patch: Patch) => Promise<void>) {
  const [status, setStatus] = useState<'saved' | 'saving'>('saved');
  // What waits, with the id it was typed into: moving from one page straight to another (a page inside a page) must not
  // write the first page's text into the second.
  const pending = useRef<{ id: string; patch: Patch } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The latest, for the timer and the leave handler.
  const saveRef = useRef(save);
  saveRef.current = save;

  const flush = () => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    const waiting = pending.current;
    if (!waiting) return;
    pending.current = null;
    saveRef.current(waiting.id, waiting.patch).then(() => setStatus(pending.current ? 'saving' : 'saved'));
  };

  const queue = (patch: Patch) => {
    if (!id) return;
    if (pending.current && pending.current.id !== id) flush();
    pending.current = { id, patch: { ...pending.current?.patch, ...patch } as Patch };
    setStatus('saving');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_AFTER_MS);
  };

  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', onHide);
    return () => { document.removeEventListener('visibilitychange', onHide); flush(); };
  }, [id]);

  return { status, queue };
}
