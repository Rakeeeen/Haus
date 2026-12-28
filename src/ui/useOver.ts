import { useEffect, useState, type RefObject } from 'react';

/** Whether the pointer is over `ref`, or over a list it opened (drawn on the body, still its own). Watched only while `on`. */
export function useOver(ref: RefObject<HTMLElement | null>, on: boolean): boolean {
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (!on) return undefined;
    setOver(!!ref.current?.matches(':hover'));
    const onOver = (e: PointerEvent) => {
      const at = e.target;
      setOver(at instanceof Element && (!!ref.current?.contains(at) || !!at.closest('[role="listbox"]')));
    };
    const onLeave = () => setOver(false);
    document.addEventListener('pointerover', onOver);
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      document.removeEventListener('pointerover', onOver);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [on]);
  return over;
}
