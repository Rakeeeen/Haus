import { useEffect, useRef } from 'react';
import { attachSheetPull } from '@/ui/sheetPull';

/**
 * The dimmed page behind a list that has come up from the bottom of a phone (global.css, `.phone-sheet`). Unseen on wider
 * screens. Render it just before the sheet: it also lets that sheet be pulled down to close (`ui/sheetPull`).
 */
export const PhoneBackdrop: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const sheet = ref.current?.nextElementSibling;
    return sheet instanceof HTMLElement ? attachSheetPull(sheet, () => closeRef.current()) : undefined;
  }, []);
  return <div ref={ref} aria-hidden className="phone-backdrop" onClick={(e) => { e.stopPropagation(); onClose(); }} />;
};
